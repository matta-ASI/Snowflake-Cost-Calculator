
import React, { useState, useEffect } from 'react';
import { IngestionPath, IngestionMethod, WarehouseSize, CustomApiLoadingMechanism } from '../types';
import { INGESTION_METHOD_OPTIONS, WAREHOUSE_SIZE_OPTIONS, CUSTOM_API_LOADING_MECHANISM_OPTIONS } from '../constants';
import Input from './ui/Input';
import Select from './ui/Select';
import Checkbox from './ui/Checkbox';

interface IngestionPathFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (path: IngestionPath) => void;
  initialPath: IngestionPath | null;
}

const IngestionPathFormModal: React.FC<IngestionPathFormModalProps> = ({ isOpen, onClose, onSave, initialPath }) => {
  const [path, setPath] = useState<Partial<IngestionPath>>({ method: IngestionMethod.COPY_INTO });

  useEffect(() => {
    if (initialPath) {
      setPath(initialPath);
    } else {
      setPath({ name: '', method: IngestionMethod.COPY_INTO, dailyDataVolumeGB: 0 });
    }
  }, [initialPath]);

  if (!isOpen) return null;

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    if (type === 'checkbox') {
        const { checked } = e.target as HTMLInputElement;
        setPath(prev => ({ ...prev, [name]: checked }));
    } else {
        const isNumeric = ['dailyDataVolumeGB', 'avgFileSizeMB', 'avgRuntimeMinutes', 'loadsPerDay', 'stagedFileRetentionDays', 'dailyFileCount', 'equivalentDailyRuntimeMins', 'kafkaClusterCost', 'kafkaConnectCost', 'monthlyLicensingCost', 'avgDailyWarehouseRuntimeHours', 'additionalTransformRuntimeHours', 'externalComputeCost', 'externalApiGatewayCost'].includes(name);
        setPath(prev => ({ ...prev, [name]: isNumeric ? parseFloat(value) : value }));
    }
  };

  const handleMethodChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newMethod = e.target.value as IngestionMethod;
    setPath(prev => ({ name: prev.name, dailyDataVolumeGB: prev.dailyDataVolumeGB, method: newMethod }));
  };
  
  const handleSave = () => {
    // Here you would add validation
    onSave(path as IngestionPath);
  };
  
  const renderMethodSpecificFields = () => {
    switch (path.method) {
      case IngestionMethod.COPY_INTO:
        return (
          <>
            <Input label="Average File Size (MB)" id="avgFileSizeMB" name="avgFileSizeMB" type="number" value={path.avgFileSizeMB || ''} onChange={handleChange} />
            <Select label="Warehouse Size" id="warehouseSize" name="warehouseSize" value={path.warehouseSize || WarehouseSize.XS} options={WAREHOUSE_SIZE_OPTIONS} onChange={handleChange} />
            <Input label="Average Runtime per Load (Minutes)" id="avgRuntimeMinutes" name="avgRuntimeMinutes" type="number" value={path.avgRuntimeMinutes || ''} onChange={handleChange} />
            <Input label="Number of Loads per Day" id="loadsPerDay" name="loadsPerDay" type="number" value={path.loadsPerDay || ''} onChange={handleChange} />
            <Input label="Staged File Retention (Days)" id="stagedFileRetentionDays" name="stagedFileRetentionDays" type="number" value={path.stagedFileRetentionDays || ''} onChange={handleChange} />
            <Checkbox label="External Stage Used?" id="externalStageUsed" name="externalStageUsed" checked={path.externalStageUsed || false} onChange={handleChange} />
            {path.externalStageUsed && (
                <>
                    <Input label="External Storage Price ($/GB/month)" id="externalStoragePriceGB" name="externalStoragePriceGB" type="number" step="0.001" value={path.externalStoragePriceGB || ''} onChange={handleChange} />
                    <Input label="External PUT/GET requests ($/1000)" id="externalRequestsPrice1000" name="externalRequestsPrice1000" type="number" step="0.001" value={path.externalRequestsPrice1000 || ''} onChange={handleChange} />
                </>
            )}
          </>
        );
      case IngestionMethod.SNOWPIPE:
          return (
              <>
                  <Input label="Daily Number of Files" id="dailyFileCount" name="dailyFileCount" type="number" value={path.dailyFileCount || ''} onChange={handleChange} />
                  <Select label="Equivalent Warehouse Size" id="equivalentWarehouseSize" name="equivalentWarehouseSize" value={path.equivalentWarehouseSize || WarehouseSize.XS} options={WAREHOUSE_SIZE_OPTIONS} onChange={handleChange} />
                  <Input label="Equivalent Daily Runtime (Minutes)" id="equivalentDailyRuntimeMins" name="equivalentDailyRuntimeMins" type="number" value={path.equivalentDailyRuntimeMins || ''} onChange={handleChange} />
                  <Input label="Staged File Retention (Days)" id="stagedFileRetentionDays" name="stagedFileRetentionDays" type="number" value={path.stagedFileRetentionDays || ''} onChange={handleChange} />
                  <Checkbox label="External Stage Used?" id="externalStageUsed" name="externalStageUsed" checked={path.externalStageUsed || false} onChange={handleChange} />
                  {path.externalStageUsed && (
                      <>
                        <Input label="External Storage Price ($/GB/month)" id="externalStoragePriceGB" name="externalStoragePriceGB" type="number" step="0.001" value={path.externalStoragePriceGB || ''} onChange={handleChange} />
                        <Input label="Cloud Notification Cost ($/1000)" id="cloudNotificationCost1000" name="cloudNotificationCost1000" type="number" step="0.0001" value={path.cloudNotificationCost1000 || ''} onChange={handleChange} />
                      </>
                  )}
              </>
          );
      case IngestionMethod.KAFKA_CONNECTOR:
        return (
            <>
                <Input label="Daily Number of Kafka Messages" id="dailyMessageCount" name="dailyMessageCount" type="number" value={path.dailyMessageCount || ''} onChange={handleChange} />
                <Checkbox label="Uses Snowpipe for Loading?" id="usesSnowpipe" name="usesSnowpipe" checked={path.usesSnowpipe || false} onChange={handleChange} />
                {!path.usesSnowpipe && (
                     <>
                        <Select label="Virtual Warehouse Size" id="warehouseSize" name="warehouseSize" value={path.warehouseSize || WarehouseSize.XS} options={WAREHOUSE_SIZE_OPTIONS} onChange={handleChange} />
                        <Input label="Average Daily Warehouse Runtime (Hours)" id="avgDailyWarehouseRuntimeHours" name="avgDailyWarehouseRuntimeHours" type="number" value={path.avgDailyWarehouseRuntimeHours || ''} onChange={handleChange} />
                     </>
                )}
                <h3 className="text-lg font-semibold text-slate-300 col-span-1 sm:col-span-2 mt-2">External Costs (User Reference)</h3>
                <Input label="Est. Monthly Kafka Cluster Cost ($)" id="kafkaClusterCost" name="kafkaClusterCost" type="number" value={path.kafkaClusterCost || ''} onChange={handleChange} />
                <Input label="Est. Monthly Kafka Connect Cost ($)" id="kafkaConnectCost" name="kafkaConnectCost" type="number" value={path.kafkaConnectCost || ''} onChange={handleChange} />
            </>
        );
      case IngestionMethod.THIRD_PARTY_TOOL:
        return (
            <>
                <Input label="Tool Name" id="toolName" name="toolName" type="text" value={path.toolName || ''} onChange={handleChange} />
                <Input label="Est. Monthly Tool Licensing Cost ($)" id="monthlyLicensingCost" name="monthlyLicensingCost" type="number" value={path.monthlyLicensingCost || ''} onChange={handleChange} />
                <Checkbox label="Uses a Dedicated Snowflake Warehouse?" id="usesDedicatedWarehouse" name="usesDedicatedWarehouse" checked={path.usesDedicatedWarehouse || false} onChange={handleChange} />
                {path.usesDedicatedWarehouse && (
                    <>
                        <Select label="Warehouse Size" id="warehouseSize" name="warehouseSize" value={path.warehouseSize || WarehouseSize.XS} options={WAREHOUSE_SIZE_OPTIONS} onChange={handleChange} />
                        <Input label="Average Daily Warehouse Runtime (Hours)" id="avgDailyWarehouseRuntimeHours" name="avgDailyWarehouseRuntimeHours" type="number" value={path.avgDailyWarehouseRuntimeHours || ''} onChange={handleChange} />
                        <Checkbox label="Pushes Transformations to Snowflake?" id="pushesTransforms" name="pushesTransforms" checked={path.pushesTransforms || false} onChange={handleChange} />
                        {path.pushesTransforms && (
                            <Input label="Additional Daily Runtime for Transforms (Hours)" id="additionalTransformRuntimeHours" name="additionalTransformRuntimeHours" type="number" value={path.additionalTransformRuntimeHours || ''} onChange={handleChange} />
                        )}
                    </>
                )}
            </>
        );
    case IngestionMethod.CUSTOM_API:
        return (
            <>
                <Select label="Loading Mechanism" id="loadingMechanism" name="loadingMechanism" value={path.loadingMechanism || CustomApiLoadingMechanism.INSERT} options={CUSTOM_API_LOADING_MECHANISM_OPTIONS} onChange={handleChange} />
                {path.loadingMechanism === CustomApiLoadingMechanism.INSERT && (
                    <>
                        <Select label="Warehouse Size" id="warehouseSize" name="warehouseSize" value={path.warehouseSize || WarehouseSize.XS} options={WAREHOUSE_SIZE_OPTIONS} onChange={handleChange} />
                        <Input label="Average Daily Warehouse Runtime (Hours)" id="avgDailyWarehouseRuntimeHours" name="avgDailyWarehouseRuntimeHours" type="number" value={path.avgDailyWarehouseRuntimeHours || ''} onChange={handleChange} />
                    </>
                )}
                {path.loadingMechanism === CustomApiLoadingMechanism.COPY_INTO && (
                    <>
                        <Input label="Average File Size (MB)" id="avgFileSizeMB" name="avgFileSizeMB" type="number" value={path.avgFileSizeMB || ''} onChange={handleChange} />
                        <Select label="Warehouse Size" id="warehouseSize" name="warehouseSize" value={path.warehouseSize || WarehouseSize.XS} options={WAREHOUSE_SIZE_OPTIONS} onChange={handleChange} />
                        <Input label="Average Runtime per Load (Minutes)" id="avgRuntimeMinutes" name="avgRuntimeMinutes" type="number" value={path.avgRuntimeMinutes || ''} onChange={handleChange} />
                        <Input label="Number of Loads per Day" id="loadsPerDay" name="loadsPerDay" type="number" value={path.loadsPerDay || ''} onChange={handleChange} />
                    </>
                )}
                {path.loadingMechanism === CustomApiLoadingMechanism.SNOWPIPE && (
                    <>
                         <Input label="Daily Number of Files" id="dailyFileCount" name="dailyFileCount" type="number" value={path.dailyFileCount || ''} onChange={handleChange} />
                        <Select label="Equivalent Warehouse Size" id="equivalentWarehouseSize" name="equivalentWarehouseSize" value={path.equivalentWarehouseSize || WarehouseSize.XS} options={WAREHOUSE_SIZE_OPTIONS} onChange={handleChange} />
                        <Input label="Equivalent Daily Runtime (Minutes)" id="equivalentDailyRuntimeMins" name="equivalentDailyRuntimeMins" type="number" value={path.equivalentDailyRuntimeMins || ''} onChange={handleChange} />
                    </>
                )}
                <h3 className="text-lg font-semibold text-slate-300 col-span-1 sm:col-span-2 mt-2">External Costs</h3>
                <Input label="Est. Monthly External Compute Cost ($)" id="externalComputeCost" name="externalComputeCost" type="number" value={path.externalComputeCost || ''} onChange={handleChange} />
                <Input label="Est. Monthly API Gateway Cost ($)" id="externalApiGatewayCost" name="externalApiGatewayCost" type="number" value={path.externalApiGatewayCost || ''} onChange={handleChange} />
            </>
        );

      default:
        return null;
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-70 flex justify-center items-center z-50 p-4">
      <div className="bg-slate-800 rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col">
        <div className="p-6 border-b border-slate-700">
            <h2 className="text-2xl font-bold text-white">{initialPath ? 'Edit' : 'Add'} Ingestion Path</h2>
        </div>
        <div className="p-6 overflow-y-auto space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                    <Input label="Path Name" id="name" name="name" type="text" value={path.name || ''} onChange={handleChange} placeholder="e.g., Daily Sales Batch" />
                </div>
                <Select label="Ingestion Method" id="method" name="method" value={path.method} options={INGESTION_METHOD_OPTIONS} onChange={handleMethodChange} />
                <Input label="Daily Data Volume (GB)" id="dailyDataVolumeGB" name="dailyDataVolumeGB" type="number" value={path.dailyDataVolumeGB || ''} onChange={handleChange} />
                {renderMethodSpecificFields()}
            </div>
        </div>
        <div className="p-6 border-t border-slate-700 flex justify-end gap-4 bg-slate-800 rounded-b-lg">
          <button onClick={onClose} className="py-2 px-4 bg-slate-600 hover:bg-slate-500 rounded-md text-white transition">Cancel</button>
          <button onClick={handleSave} className="py-2 px-4 bg-snowflake-blue hover:bg-blue-400 rounded-md text-white font-bold transition">{initialPath ? 'Save Changes' : 'Add Path'}</button>
        </div>
      </div>
    </div>
  );
};

export default IngestionPathFormModal;
