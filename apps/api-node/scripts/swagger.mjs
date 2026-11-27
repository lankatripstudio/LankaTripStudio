import swaggerAutogen from "swagger-autogen";
import { readFileSync, writeFileSync } from "node:fs";

const doc = {
  info: {
    title: "Lanka Trip Studio API",
    version: "1.0.0",
    description: "Express + TypeScript backend for Lanka Trip Studio",
  },
  host: "localhost:5158",
  schemes: ["http"],
  securityDefinitions: {
    bearerAuth: {
      type: "apiKey",
      name: "Authorization",
      in: "header",
      description: "Enter: Bearer <your-jwt-token>",
    },
  },
};

await swaggerAutogen({ openapi: "3.0.0" })("./src/swagger-output.json", ["./src/server.ts"], doc);
const output = "./src/swagger-output.json";
const specification = JSON.parse(readFileSync(output, "utf8"));
// Express accepts both spellings; publish the canonical collection path.
if (specification.paths["/api/inquiries/"]) {
  specification.paths["/api/inquiries"] = specification.paths["/api/inquiries/"];
  delete specification.paths["/api/inquiries/"];
  writeFileSync(output, `${JSON.stringify(specification, null, 2)}\n`);
}
