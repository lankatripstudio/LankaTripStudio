require("dotenv/config");
const { Client } = require("pg");
const { existsSync } = require("node:fs");
const { resolve } = require("node:path");

const database = new Client({ connectionString: process.env.DATABASE_URL });
const baseUrl = process.env.CATALOG_API_URL ?? "http://localhost:5262";
const expectedCities = ["Colombo", "Ella", "Galle", "Kandy", "Kitulgala", "Mirissa",
  "Nuwara Eliya", "Ratnapura", "Sigiriya", "Yala"];
const expectedTypes = ["Hotel", "Restaurant", "Night Club", "Pub", "Show"];

function validPhoto(imageUrl) {
  return /^https:\/\/images\.unsplash\.com\/photo-\d{10,13}-[a-z0-9]+\?auto=format&fit=crop&w=1200&q=80$/.test(imageUrl);
}

async function endpoint(path) {
  const response = await fetch(`${baseUrl}/api/catalog/${path}`, { signal: AbortSignal.timeout(15000) });
  if (!response.ok) throw new Error(`${path} returned HTTP ${response.status}`);
  const rows = await response.json();
  if (!Array.isArray(rows)) throw new Error(`${path} did not return an array`);
  if (rows.some((row) => !validPhoto(row.imageUrl))) throw new Error(`${path} contains a blank, placeholder, or non-curated imageUrl`);
  return rows;
}

(async () => {
  await database.connect();
  const tableRows = await database.query(`select table_name from information_schema.tables
    where table_schema = 'public' and lower(table_name) in ('listings','activities','hotels','cities','cityactivities')`);
  console.log("Catalog tables:", tableRows.rows.map((row) => row.table_name).sort().join(", "));
  const seeded = await database.query(`select "Destination" city,
    case when "Description" like 'Sample hotel listing%' then 'Hotel'
      when "Description" like 'Sample restaurant listing%' then 'Restaurant'
      when "Description" like 'Sample night club listing%' then 'Night Club'
      when "Description" like 'Sample pub listing%' then 'Pub'
      when "Description" like 'Sample show listing%' then 'Show' end as type,
    count(*)::int total, count(distinct "ImageUrl")::int distinct_images,
    bool_and("IsPublished" and "IsVisible") visible
    from "Listings" where "Description" like 'Sample % listing for %'
    group by 1,2 order by 1,2`);
  for (const city of expectedCities) for (const type of expectedTypes) {
    const row = seeded.rows.find((item) => item.city === city && item.type === type);
    if (!row || row.total !== 8 || row.distinct_images !== 8 || !row.visible) {
      throw new Error(`Image rotation or coverage failed for ${city} / ${type}: ${JSON.stringify(row)}`);
    }
  }
  if (seeded.rows.length !== 50) throw new Error(`Expected 50 venue groups; got ${seeded.rows.length}`);
  for (const table of ["Listings", "CityActivities"]) {
    const { rows } = await database.query(`select "ImageUrl" from "${table}"`);
    const invalid = rows.find((row) => !validPhoto(row.ImageUrl));
    if (invalid) throw new Error(`${table} contains a blank, placeholder, or non-curated image: ${invalid.ImageUrl}`);
    console.log(`${table}: ${rows.length} curated photo URLs`);
  }
  const cities = await database.query(`select "Name", "ImageUrl" from "Cities"`);
  for (const city of cities.rows) {
    const image = city.ImageUrl;
    if (!image || !(validPhoto(image) ||
      (image.startsWith("/images/") && existsSync(resolve("../web/public", image.slice(1)))))) {
      throw new Error(`City ${city.Name} has a missing image`);
    }
  }
  const [listings, activities] = await Promise.all([endpoint("listings"), endpoint("activities")]);
  if (listings.length < 400 || activities.length !== 29) throw new Error(`Unexpected endpoint counts: ${listings.length} listings, ${activities.length} activities`);
  console.log(`API: ${listings.length} listings and ${activities.length} activities with non-null curated imageUrl values.`);
  console.log("All 50 city/type groups have 8 distinct photo URLs.");
})().catch((error) => { console.error(error); process.exitCode = 1; }).finally(() => database.end());
