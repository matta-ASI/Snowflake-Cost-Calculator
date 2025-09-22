
import { GlobalSettings, WarehouseSize } from './types';

export const DEFAULT_GLOBAL_SETTINGS: GlobalSettings = {
  creditPrice: 3.00,
  storagePriceTB: 40.00,
  snowpipeFileOverhead: 0.06,
  timeTravelFailSafeMultiplier: 2.0, // Default more common value
  cloudServicesMultiplier: 0.10,
};

export const WAREHOUSE_CREDITS_PER_HOUR: { [key in WarehouseSize]: number } = {
  [WarehouseSize.XS]: 1,
  [WarehouseSize.S]: 2,
  [WarehouseSize.M]: 4,
  [WarehouseSize.L]: 8,
  [WarehouseSize.XL]: 16,
  [WarehouseSize.XXL]: 32,
  [WarehouseSize.XXXL]: 64,
  [WarehouseSize.XXXXL]: 128,
};

export const INGESTION_METHOD_OPTIONS = [
    { value: 'COPY_INTO', label: 'COPY INTO (Batch)' },
    { value: 'SNOWPIPE', label: 'Snowpipe' },
    { value: 'KAFKA_CONNECTOR', label: 'Kafka Connector' },
    { value: 'THIRD_PARTY_TOOL', label: 'Third-Party ETL/ELT' },
    { value: 'CUSTOM_API', label: 'Custom API / External' },
];

export const WAREHOUSE_SIZE_OPTIONS = Object.keys(WarehouseSize).map(key => ({
    value: key,
    label: key
}));

export const CUSTOM_API_LOADING_MECHANISM_OPTIONS = [
    { value: 'INSERT', label: 'INSERT Statements' },
    { value: 'COPY_INTO', label: 'Triggered COPY INTO' },
    { value: 'SNOWPIPE', label: 'Triggered Snowpipe' },
];
