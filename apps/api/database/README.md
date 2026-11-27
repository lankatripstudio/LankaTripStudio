# Database schema snapshot

[`schema.sql`](schema.sql) contains the current PostgreSQL table, index, and foreign key definitions. It contains no application data, database owner, grants, or credentials.

To inspect the schema in a separate, empty database:

```sh
psql -X -v ON_ERROR_STOP=1 -d your_empty_database -f apps/api/database/schema.sql
```

For a new development database that will receive future EF Core updates, use the project migrations instead. Configure `DefaultConnection` in your local `appsettings.Development.json`, then run this from `apps/api/TripLanka.Api`:

```sh
dotnet ef database update --project ../TripLanka.Infrastructure
```

The schema snapshot omits rows from `__EFMigrationsHistory`. Importing it creates the tables but does not mark EF migrations as applied, so do not run `database update` against that imported database without reconciling its migration history.
