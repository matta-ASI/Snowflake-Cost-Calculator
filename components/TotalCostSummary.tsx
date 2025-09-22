
import React from 'react';
import { TotalCost } from '../types';
import Card from './ui/Card';

interface TotalCostSummaryProps {
  totalCost: TotalCost | null;
}

const CostRow: React.FC<{ label: string; value: number }> = ({ label, value }) => (
  <div className="flex justify-between items-center py-2 border-b border-slate-700 last:border-b-0">
    <span className="text-slate-400">{label}</span>
    <span className="font-semibold text-white">${value.toFixed(2)}</span>
  </div>
);

const TotalCostSummary: React.FC<TotalCostSummaryProps> = ({ totalCost }) => {
  if (!totalCost) {
    return (
        <Card className="sticky top-8">
            <h2 className="text-2xl font-bold mb-4 text-gray-100">Cost Summary</h2>
            <p className="text-slate-400">Add an ingestion path to see cost estimates.</p>
        </Card>
    );
  }

  return (
    <Card className="sticky top-8">
      <h2 className="text-2xl font-bold mb-2 text-gray-100">Total Monthly Cost</h2>
      <p className="text-5xl font-extrabold text-green-400 mb-6">${totalCost.grandTotalMonthly.toFixed(2)}</p>
      
      <div className="space-y-2">
        <h3 className="text-lg font-bold text-slate-200 border-b border-slate-600 pb-2 mb-2">Detailed Breakdown</h3>
        <CostRow label="Snowflake Compute" value={totalCost.snowflakeCompute} />
        <CostRow label="Cloud Services" value={totalCost.cloudServices} />
        <CostRow label="Table Storage" value={totalCost.snowflakeTableStorage} />
        <CostRow label="Staged Storage (Internal)" value={totalCost.snowflakeStagedStorage} />
        <CostRow label="Snowpipe File Overhead" value={totalCost.snowpipeFileOverhead} />
        <CostRow label="Third-Party Licensing" value={totalCost.thirdPartyToolLicensing} />
        <CostRow label="External Infra (User Input)" value={totalCost.externalInfrastructureUserInput} />
        <CostRow label="External Staged Storage" value={totalCost.externalStagedStorage} />
        <CostRow label="External Requests/Notifications" value={totalCost.externalRequestsOrNotifications} />
      </div>
    </Card>
  );
};

export default TotalCostSummary;
