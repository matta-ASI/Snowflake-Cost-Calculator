
import React from 'react';
import { IngestionPath, TotalCost } from '../types';
import Card from './ui/Card';
import { PencilIcon, TrashIcon } from './Icons';
import { INGESTION_METHOD_OPTIONS } from '../constants';


interface IngestionPathCardProps {
  path: IngestionPath;
  onEdit: (path: IngestionPath) => void;
  onDelete: (pathId: string) => void;
  totalCost: TotalCost | null;
}

const IngestionPathCard: React.FC<IngestionPathCardProps> = ({ path, onEdit, onDelete, totalCost }) => {
    
    const pathCostDetails = totalCost?.pathDetails.find(p => p.id === path.id);
    const pathCost = pathCostDetails?.cost || 0;
    const methodLabel = INGESTION_METHOD_OPTIONS.find(opt => opt.value === path.method)?.label || path.method;

  return (
    <Card className="hover:border-snowflake-blue transition duration-300">
      <div className="flex justify-between items-start">
        <div>
          <h3 className="text-xl font-bold text-white">{path.name}</h3>
          <p className="text-sm text-snowflake-blue font-semibold">{methodLabel}</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => onEdit(path)} className="text-slate-400 hover:text-white p-2 rounded-full bg-slate-700 hover:bg-slate-600 transition">
            <PencilIcon />
          </button>
          <button onClick={() => onDelete(path.id)} className="text-slate-400 hover:text-red-500 p-2 rounded-full bg-slate-700 hover:bg-red-900 transition">
            <TrashIcon />
          </button>
        </div>
      </div>
      <div className="mt-4 pt-4 border-t border-slate-700 flex justify-between items-center">
        <p className="text-slate-400">Daily Volume: <span className="font-semibold text-white">{path.dailyDataVolumeGB} GB</span></p>
        <div className="text-right">
            <p className="text-slate-400 text-sm">Estimated Monthly Cost</p>
            <p className="text-2xl font-bold text-green-400">${pathCost.toFixed(2)}</p>
        </div>
      </div>
    </Card>
  );
};

export default IngestionPathCard;
