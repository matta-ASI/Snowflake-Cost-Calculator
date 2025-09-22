import {
  GlobalSettings,
  IngestionPath,
  IngestionMethod,
  StorageCosts,
  PathCostBreakdown,
  TotalCost,
  CopyIntoPath,
  SnowpipePath,
  KafkaConnectorPath,
  ThirdPartyToolPath,
  CustomApiPath,
  CustomApiLoadingMechanism,
  // FIX: Import WarehouseSize enum to be used for default values.
  WarehouseSize
} from '../types';
import { WAREHOUSE_CREDITS_PER_HOUR } from '../constants';

export class CostCalculator {
  private globalSettings: GlobalSettings;

  constructor(globalSettings: GlobalSettings) {
    this.globalSettings = globalSettings;
  }

  private calculateStorageCosts(
    dailyDataGB: number,
    stagedDataGB: number,
    externalStageUsed: boolean,
    externalStoragePriceGB?: number
  ): StorageCosts {
    const monthlyNewTableDataTB = (dailyDataGB * 30) / 1024;
    const snowflakeTableStorageCost =
      monthlyNewTableDataTB *
      this.globalSettings.timeTravelFailSafeMultiplier *
      this.globalSettings.storagePriceTB;

    let snowflakeStagedStorageCost = 0;
    let externalStagedStorageCost = 0;
    
    if (stagedDataGB > 0) {
      if (externalStageUsed) {
        externalStagedStorageCost = (stagedDataGB / 1024) * (externalStoragePriceGB || 0);
      } else {
        snowflakeStagedStorageCost = (stagedDataGB / 1024) * this.globalSettings.storagePriceTB;
      }
    }

    return {
      snowflakeTableStorage: snowflakeTableStorageCost,
      snowflakeStagedStorage: snowflakeStagedStorageCost,
      externalStagedStorage: externalStagedStorageCost,
    };
  }

  private calculateCopyIntoCost(path: CopyIntoPath): PathCostBreakdown {
    const whCreditsPerHour = WAREHOUSE_CREDITS_PER_HOUR[path.warehouseSize];
    const totalLoadTimeMinutesMonth = path.avgRuntimeMinutes * path.loadsPerDay * 30;
    const warehouseCreditsMonth = (whCreditsPerHour / 60) * totalLoadTimeMinutesMonth;
    const computeCost = warehouseCreditsMonth * this.globalSettings.creditPrice;
    const cloudServicesCost = computeCost * this.globalSettings.cloudServicesMultiplier;

    const stagedDataGB = path.dailyDataVolumeGB * path.stagedFileRetentionDays;
    const storageCosts = this.calculateStorageCosts(path.dailyDataVolumeGB, stagedDataGB, path.externalStageUsed, path.externalStoragePriceGB);

    let externalRequestsCost = 0;
    if (path.externalStageUsed && path.avgFileSizeMB > 0) {
      const totalMonthlyFiles = (path.dailyDataVolumeGB * 1024 / path.avgFileSizeMB) * 30;
      externalRequestsCost = (totalMonthlyFiles / 1000) * (path.externalRequestsPrice1000 || 0);
    }

    const totalPathCost = computeCost + cloudServicesCost + storageCosts.snowflakeTableStorage + storageCosts.snowflakeStagedStorage + storageCosts.externalStagedStorage + externalRequestsCost;
    return { compute: computeCost, cloudServices: cloudServicesCost, storage: storageCosts, externalRequests: externalRequestsCost, totalPathCost };
  }

  private calculateSnowpipeCost(path: SnowpipePath): PathCostBreakdown {
    const whCreditsPerHour = WAREHOUSE_CREDITS_PER_HOUR[path.equivalentWarehouseSize];
    const equivalentRuntimeHoursMonth = (path.equivalentDailyRuntimeMins / 60) * 30;
    const snowpipeComputeCredits = whCreditsPerHour * equivalentRuntimeHoursMonth;
    const computeCost = snowpipeComputeCredits * this.globalSettings.creditPrice;

    const totalMonthlyFiles = path.dailyFileCount * 30;
    const fileOverheadCost = (totalMonthlyFiles / 1000) * this.globalSettings.snowpipeFileOverhead;
    const cloudServicesCost = computeCost * this.globalSettings.cloudServicesMultiplier;

    const stagedDataGB = path.dailyDataVolumeGB * path.stagedFileRetentionDays;
    const storageCosts = this.calculateStorageCosts(path.dailyDataVolumeGB, stagedDataGB, path.externalStageUsed, path.externalStoragePriceGB);

    let externalNotificationsCost = 0;
    if (path.externalStageUsed) {
        externalNotificationsCost = (totalMonthlyFiles / 1000) * (path.cloudNotificationCost1000 || 0);
    }
    
    const totalPathCost = computeCost + fileOverheadCost + cloudServicesCost + storageCosts.snowflakeTableStorage + storageCosts.snowflakeStagedStorage + storageCosts.externalStagedStorage + externalNotificationsCost;
    return { compute: computeCost, fileOverhead: fileOverheadCost, cloudServices: cloudServicesCost, storage: storageCosts, externalNotifications: externalNotificationsCost, totalPathCost };
  }

  private calculateKafkaConnectorCost(path: KafkaConnectorPath): PathCostBreakdown {
      let computeCost = 0;
      let fileOverheadCost = 0;
      // Kafka Connector uses Snowpipe under the hood. The logic is similar.
      if (path.usesSnowpipe) {
        // We'll treat dailyMessageCount as dailyFileCount for estimation
        const totalMonthlyMessages = path.dailyMessageCount * 30;
        fileOverheadCost = (totalMonthlyMessages / 1000) * this.globalSettings.snowpipeFileOverhead;
        // Assume some base compute for Kafka connector + snowpipe
        const baseComputeCredits = (path.dailyDataVolumeGB * 30) * 0.1; // Heuristic: 0.1 credit per TB
        computeCost = baseComputeCredits * this.globalSettings.creditPrice;
      } else if (path.warehouseSize && path.avgDailyWarehouseRuntimeHours) {
        const whCreditsPerHour = WAREHOUSE_CREDITS_PER_HOUR[path.warehouseSize];
        const runtimeHoursMonth = path.avgDailyWarehouseRuntimeHours * 30;
        computeCost = whCreditsPerHour * runtimeHoursMonth * this.globalSettings.creditPrice;
      }
      
      const cloudServicesCost = computeCost * this.globalSettings.cloudServicesMultiplier;
      // Staging for Kafka is handled internally, minimal retention
      const storageCosts = this.calculateStorageCosts(path.dailyDataVolumeGB, 0, false);
      const externalInfraCost = (path.kafkaClusterCost || 0) + (path.kafkaConnectCost || 0);

      const totalPathCost = computeCost + fileOverheadCost + cloudServicesCost + storageCosts.snowflakeTableStorage + externalInfraCost;
      return { compute: computeCost, fileOverhead: fileOverheadCost, cloudServices: cloudServicesCost, storage: storageCosts, externalInfra: externalInfraCost, totalPathCost };
  }

  private calculateThirdPartyToolCost(path: ThirdPartyToolPath): PathCostBreakdown {
      let computeCost = 0;
      if (path.usesDedicatedWarehouse && path.warehouseSize && path.avgDailyWarehouseRuntimeHours) {
          const whCreditsPerHour = WAREHOUSE_CREDITS_PER_HOUR[path.warehouseSize];
          let totalHours = path.avgDailyWarehouseRuntimeHours;
          if (path.pushesTransforms && path.additionalTransformRuntimeHours) {
              totalHours += path.additionalTransformRuntimeHours;
          }
          const runtimeHoursMonth = totalHours * 30;
          computeCost = whCreditsPerHour * runtimeHoursMonth * this.globalSettings.creditPrice;
      }
      const cloudServicesCost = computeCost * this.globalSettings.cloudServicesMultiplier;
      const storageCosts = this.calculateStorageCosts(path.dailyDataVolumeGB, 0, false);
      const licensingCost = path.monthlyLicensingCost;

      const totalPathCost = computeCost + cloudServicesCost + storageCosts.snowflakeTableStorage + licensingCost;
      return { compute: computeCost, cloudServices: cloudServicesCost, storage: storageCosts, licensing: licensingCost, totalPathCost };
  }

  private calculateCustomApiCost(path: CustomApiPath): PathCostBreakdown {
      let breakdown: PathCostBreakdown = { compute: 0, cloudServices: 0, storage: { snowflakeTableStorage: 0, snowflakeStagedStorage: 0, externalStagedStorage: 0 }, totalPathCost: 0};
      
      if (path.loadingMechanism === CustomApiLoadingMechanism.INSERT && path.warehouseSize && path.avgDailyWarehouseRuntimeHours) {
          const whCreditsPerHour = WAREHOUSE_CREDITS_PER_HOUR[path.warehouseSize];
          const runtimeHoursMonth = path.avgDailyWarehouseRuntimeHours * 30;
          const computeCost = whCreditsPerHour * runtimeHoursMonth * this.globalSettings.creditPrice;
          const cloudServicesCost = computeCost * this.globalSettings.cloudServicesMultiplier;
          const storageCosts = this.calculateStorageCosts(path.dailyDataVolumeGB, 0, false);
          breakdown = { compute: computeCost, cloudServices: cloudServicesCost, storage: storageCosts, totalPathCost: computeCost + cloudServicesCost + storageCosts.snowflakeTableStorage };
      } else if (path.loadingMechanism === CustomApiLoadingMechanism.COPY_INTO) {
           breakdown = this.calculateCopyIntoCost({
               ...path,
               method: IngestionMethod.COPY_INTO,
               avgFileSizeMB: path.avgFileSizeMB || 1,
               // FIX: Use WarehouseSize enum member instead of string literal to satisfy type checker.
               warehouseSize: path.warehouseSize || WarehouseSize.XS,
               avgRuntimeMinutes: path.avgRuntimeMinutes || 1,
               loadsPerDay: path.loadsPerDay || 1,
               externalStageUsed: false,
               stagedFileRetentionDays: 1, // Assume short retention for API drops
           });
      } else if (path.loadingMechanism === CustomApiLoadingMechanism.SNOWPIPE) {
           breakdown = this.calculateSnowpipeCost({
               ...path,
               method: IngestionMethod.SNOWPIPE,
               dailyFileCount: path.dailyFileCount || 1,
               // FIX: Use WarehouseSize enum member instead of string literal to satisfy type checker.
               equivalentWarehouseSize: path.equivalentWarehouseSize || WarehouseSize.XS,
               equivalentDailyRuntimeMins: path.equivalentDailyRuntimeMins || 1,
               externalStageUsed: false,
               stagedFileRetentionDays: 1,
           });
      }

      const externalInfraCost = path.externalComputeCost + path.externalApiGatewayCost;
      breakdown.externalInfra = externalInfraCost;
      breakdown.totalPathCost += externalInfraCost;
      
      return breakdown;
  }


  public calculateTotalCost(ingestionPaths: IngestionPath[]): TotalCost {
    const totalCosts: TotalCost = {
      snowflakeCompute: 0,
      snowpipeFileOverhead: 0,
      snowflakeTableStorage: 0,
      snowflakeStagedStorage: 0,
      cloudServices: 0,
      externalStagedStorage: 0,
      externalRequestsOrNotifications: 0,
      externalInfrastructureUserInput: 0,
      thirdPartyToolLicensing: 0,
      grandTotalMonthly: 0,
      pathDetails: [],
    };

    for (const path of ingestionPaths) {
      let pathCostBreakdown: PathCostBreakdown | null = null;
      switch (path.method) {
        case IngestionMethod.COPY_INTO:
          pathCostBreakdown = this.calculateCopyIntoCost(path);
          break;
        case IngestionMethod.SNOWPIPE:
          pathCostBreakdown = this.calculateSnowpipeCost(path);
          break;
        case IngestionMethod.KAFKA_CONNECTOR:
            pathCostBreakdown = this.calculateKafkaConnectorCost(path);
            break;
        case IngestionMethod.THIRD_PARTY_TOOL:
            pathCostBreakdown = this.calculateThirdPartyToolCost(path);
            break;
        case IngestionMethod.CUSTOM_API:
            pathCostBreakdown = this.calculateCustomApiCost(path);
            break;
      }
      
      if (pathCostBreakdown) {
        totalCosts.snowflakeCompute += pathCostBreakdown.compute;
        totalCosts.snowpipeFileOverhead += pathCostBreakdown.fileOverhead || 0;
        totalCosts.snowflakeTableStorage += pathCostBreakdown.storage.snowflakeTableStorage;
        totalCosts.snowflakeStagedStorage += pathCostBreakdown.storage.snowflakeStagedStorage;
        totalCosts.cloudServices += pathCostBreakdown.cloudServices;
        totalCosts.externalStagedStorage += pathCostBreakdown.storage.externalStagedStorage;
        totalCosts.externalRequestsOrNotifications += (pathCostBreakdown.externalRequests || 0) + (pathCostBreakdown.externalNotifications || 0);
        totalCosts.externalInfrastructureUserInput += pathCostBreakdown.externalInfra || 0;
        totalCosts.thirdPartyToolLicensing += pathCostBreakdown.licensing || 0;
        totalCosts.grandTotalMonthly += pathCostBreakdown.totalPathCost;

        totalCosts.pathDetails.push({
          id: path.id,
          name: path.name,
          cost: pathCostBreakdown.totalPathCost,
          breakdown: pathCostBreakdown,
        });
      }
    }
    return totalCosts;
  }
}
