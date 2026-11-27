import swaggerAutogen from "swagger-autogen";

const doc = {
  info: {
    title: "Lanka Trip Studio API",
    version: "1.0.0",
    description: "Express + TypeScript backend for Lanka Trip Studio",
  },
  host: "localhost:5262",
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

const outputFile = "./swagger-output.json";
// Point to the file(s) where app.use("/api/...", router) is registered
const endpointsFiles = ["./src/server.ts"];

swaggerAutogen({ openapi: "3.0.0" })(outputFile, endpointsFiles, doc);