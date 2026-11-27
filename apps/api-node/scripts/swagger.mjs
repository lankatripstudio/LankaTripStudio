import swaggerAutogen from "swagger-autogen";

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
