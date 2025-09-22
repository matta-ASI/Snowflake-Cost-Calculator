
export enum IngestionMethod {
  COPY_INTO = 'COPY_INTO',
  SNOWPIPE = 'SNOWPIPE',
  KAFKA_CONNECTOR = 'KAFKA_CONNECTOR',
  THIRD_PARTY_TOOL = 'THIRD_PARTY_TOOL',
  CUSTOM_API = 'CUSTOM_API',
}

export enum WarehouseSize {
  XS = 'XS',
  S = 'S',
  M = 'M',
  L = 'L',
  XL = 'XL',
  XXL = '2XL',
  XXXL = '3XL',
  XXXXL = '4XL'
}

export interface GlobalSettings {
  creditPrice: number;
  storagePriceTB: number;
  snowpipeFileOverhead: number;
  timeTravelFailSafeMultiplier: number;
  cloudServicesMultiplier: number;
}

export interface BaseIngestionPath {
  id: string;
  name: string;
  method: IngestionMethod;
  dailyDataVolumeGB: number;
}

export interface CopyIntoPath extends BaseIngestionPath {
  method: IngestionMethod.COPY_INTO;
  avgFileSizeMB: number;
  warehouseSize: WarehouseSize;
  avgRuntimeMinutes: number;
  loadsPerDay: number;
  externalStageUsed: boolean;
  externalStoragePriceGB?: number;
  externalRequestsPrice1000?: number;
  stagedFileRetentionDays: number;
}

export interface SnowpipePath extends BaseIngestionPath {
  method: IngestionMethod.SNOWPIPE;
  dailyFileCount: number;
  equivalentWarehouseSize: WarehouseSize;
  equivalentDailyRuntimeMins: number;
  externalStageUsed: boolean;
  externalStoragePriceGB?: number;
  cloudNotificationCost1000?: number;
  stagedFileRetentionDays: number;
}

export interface KafkaConnectorPath extends BaseIngestionPath {
  method: IngestionMethod.KAFKA_CONNECTOR;
  dailyMessageCount: number;
  usesSnowpipe: boolean;
  warehouseSize?: WarehouseSize;
  avgDailyWarehouseRuntimeHours?: number;
  kafkaClusterCost?: number;
  kafkaConnectCost?: number;
}

export interface ThirdPartyToolPath extends BaseIngestionPath {
  method: IngestionMethod.THIRD_PARTY_TOOL;
  toolName: string;
  monthlyLicensingCost: number;
  usesDedicatedWarehouse: boolean;
  warehouseSize?: WarehouseSize;
  avgDailyWarehouseRuntimeHours?: number;
  pushesTransforms: boolean;
  additionalTransformRuntimeHours?: number;
}

export enum CustomApiLoadingMechanism {
    INSERT = 'INSERT',
    COPY_INTO = 'COPY_INTO',
    SNOWPIPE = 'SNOWPIPE'
}

export interface CustomApiPath extends BaseIngestionPath {
    method: IngestionMethod.CUSTOM_API;
    loadingMechanism: CustomApiLoadingMechanism;
    warehouseSize?: WarehouseSize;
    avgDailyWarehouseRuntimeHours?: number;
    // For triggered COPY/SNOWPIPE
    avgFileSizeMB?: number;
    avgRuntimeMinutes?: number;
    loadsPerDay?: number;
    dailyFileCount?: number;
    equivalentWarehouseSize?: WarehouseSize;
    equivalentDailyRuntimeMins?: number;
    // External costs
    externalComputeCost: number;
    externalApiGatewayCost: number;
}


export type IngestionPath = CopyIntoPath | SnowpipePath | KafkaConnectorPath | ThirdPartyToolPath | CustomApiPath;

export interface StorageCosts {
  snowflakeTableStorage: number;
  snowflakeStagedStorage: number;
  externalStagedStorage: number;
}

export interface PathCostBreakdown {
  compute: number;
  cloudServices: number;
  storage: StorageCosts;
  fileOverhead?: number;
  externalRequests?: number;
  externalNotifications?: number;
  licensing?: number;
  externalInfra?: number;
  totalPathCost: number;
}

export interface TotalCost {
  snowflakeCompute: number;
  snowpipeFileOverhead: number;
  snowflakeTableStorage: number;
  snowflakeStagedStorage: number;
  cloudServices: number;
  externalStagedStorage: number;
  externalRequestsOrNotifications: number;
  externalInfrastructureUserInput: number;
  thirdPartyToolLicensing: number;
  grandTotalMonthly: number;
  pathDetails: {
    id: string;
    name: string;
    cost: number;
    breakdown: PathCostBreakdown;
  }[];
}
