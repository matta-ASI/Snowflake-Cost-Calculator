
import { GoogleGenAI, Type } from "@google/genai";
import { IngestionMethod, IngestionPath, WarehouseSize, CustomApiLoadingMechanism } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });

// This schema guides the AI to return data in the exact structure we need.
const responseSchema = {
    type: Type.ARRAY,
    items: {
        type: Type.OBJECT,
        properties: {
            name: { type: Type.STRING, description: 'A descriptive name for the ingestion path, e.g., "S3 Batch Load" or "Real-time IoT Stream".' },
            method: { type: Type.STRING, enum: Object.values(IngestionMethod), description: 'The specific ingestion method identified.' },
            dailyDataVolumeGB: { type: Type.NUMBER, description: 'The daily data volume in Gigabytes. Infer a reasonable default if not specified.' },
            
            // COPY_INTO specific
            avgFileSizeMB: { type: Type.NUMBER, description: "For COPY_INTO: Average size of each file in Megabytes." },
            warehouseSize: { type: Type.STRING, enum: Object.values(WarehouseSize), description: "For COPY_INTO, Kafka, or Custom API: The size of the virtual warehouse." },
            avgRuntimeMinutes: { type: Type.NUMBER, description: "For COPY_INTO: The average time in minutes for each load operation." },
            loadsPerDay: { type: Type.NUMBER, description: "For COPY_INTO: The number of times the load runs per day." },
            
            // SNOWPIPE specific
            dailyFileCount: { type: Type.NUMBER, description: "For Snowpipe: The total number of files ingested per day." },
            equivalentWarehouseSize: { type: Type.STRING, enum: Object.values(WarehouseSize), description: "For Snowpipe: The equivalent warehouse size for compute calculation." },
            equivalentDailyRuntimeMins: { type: Type.NUMBER, description: "For Snowpipe: The equivalent daily runtime in minutes." },

            // Shared properties for staged files
            stagedFileRetentionDays: { type: Type.NUMBER, description: "For COPY_INTO and Snowpipe: Number of days files are kept in the stage. Default to 1 if not specified." },
            externalStageUsed: { type: Type.BOOLEAN, description: "For COPY_INTO and Snowpipe: True if an external stage (like S3, GCS, Azure Blob) is used." },

            // KAFKA specific
            dailyMessageCount: { type: Type.NUMBER, description: "For Kafka: The total number of messages ingested per day." },
            usesSnowpipe: { type: Type.BOOLEAN, description: "For Kafka: True if the Kafka Connector is using Snowpipe for loading." },
            avgDailyWarehouseRuntimeHours: { type: Type.NUMBER, description: "For Kafka (not using Snowpipe), Third-Party, or Custom API: The average daily runtime of the warehouse in hours." },
           
            // THIRD_PARTY_TOOL specific
            toolName: { type: Type.STRING, description: "For Third-Party: The name of the ETL/ELT tool (e.g., Fivetran, dbt)." },
            monthlyLicensingCost: { type: Type.NUMBER, description: "For Third-Party: The estimated monthly license cost for the tool." },
            usesDedicatedWarehouse: { type: Type.BOOLEAN, description: "For Third-Party: True if the tool uses its own dedicated warehouse." },
            
            // CUSTOM_API specific
            loadingMechanism: { type: Type.STRING, enum: Object.values(CustomApiLoadingMechanism), description: "For Custom API: The underlying loading mechanism used." },
            externalComputeCost: { type: Type.NUMBER, description: "For Custom API: The estimated monthly cost of external compute (e.g., AWS Lambda, Azure Functions)." },
            externalApiGatewayCost: { type: Type.NUMBER, description: "For Custom API: The estimated monthly cost of the API Gateway." }
        },
        required: ["name", "method", "dailyDataVolumeGB"]
    }
};

const systemInstruction = `You are an expert Snowflake Data Architect. Your task is to analyze a data architecture diagram and identify all distinct data ingestion pipelines flowing into Snowflake.
For each pipeline you find, extract its properties based on the provided JSON schema.
- Infer reasonable defaults for any missing information. For example, if a warehouse size isn't specified for a batch job, you might default to 'XS' or 'S'. If daily data volume is not mentioned, estimate based on the context (e.g., 'real-time stream' might be smaller than 'daily batch').
- Pay close attention to keywords and icons. 'S3', 'GCS', 'Blob' icons imply external stages. 'Kafka' implies the Kafka connector. 'API' implies a custom solution. A clock icon on a warehouse implies a scheduled COPY INTO job. A pipe icon implies Snowpipe.
- Return the information as a valid JSON array of objects that strictly adheres to the schema. Do not return any other text or explanation.`;

export const analyzeArchitectureDiagram = async (
  base64ImageData: string,
  mimeType: string
): Promise<Partial<IngestionPath>[]> => {

  const imagePart = {
    inlineData: {
      data: base64ImageData,
      mimeType: mimeType,
    },
  };

  const textPart = {
    text: "Analyze this diagram and extract all Snowflake ingestion pipelines.",
  };

  try {
    const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: { parts: [imagePart, textPart] },
        config: {
            systemInstruction,
            responseMimeType: "application/json",
            responseSchema: responseSchema,
        },
    });

    const jsonText = response.text.trim();
    if (!jsonText) {
        throw new Error("API returned an empty response.");
    }
    const parsedJson = JSON.parse(jsonText);
    return parsedJson as Partial<IngestionPath>[];

  } catch (error) {
    console.error("Error calling Gemini API:", error);
    throw new Error("Failed to process the architecture diagram with the AI model.");
  }
};
