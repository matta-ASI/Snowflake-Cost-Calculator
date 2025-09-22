
import React, { useState } from 'react';
import { GlobalSettings } from '../types';
import Card from './ui/Card';
import Input from './ui/Input';
import { ChevronDownIcon } from './Icons';

interface GlobalSettingsProps {
  settings: GlobalSettings;
  onSettingsChange: (settings: GlobalSettings) => void;
}

const GlobalSettingsComponent: React.FC<GlobalSettingsProps> = ({ settings, onSettingsChange }) => {
  const [isOpen, setIsOpen] = useState(true);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onSettingsChange({
      ...settings,
      [e.target.name]: parseFloat(e.target.value) || 0,
    });
  };

  return (
    <Card>
      <button 
        className="w-full flex justify-between items-center text-left text-xl font-bold text-gray-100"
        onClick={() => setIsOpen(!isOpen)}
      >
        Global Settings
        <ChevronDownIcon className={`transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`} />
      </button>
      <div className={`overflow-hidden transition-all duration-500 ${isOpen ? 'max-h-screen mt-4' : 'max-h-0'}`}>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-4 border-t border-slate-700">
          <Input
            label="Credit Price ($)"
            id="creditPrice"
            name="creditPrice"
            type="number"
            step="0.01"
            value={settings.creditPrice}
            onChange={handleChange}
          />
          <Input
            label="Storage Price ($/TB/month)"
            id="storagePriceTB"
            name="storagePriceTB"
            type="number"
            step="0.01"
            value={settings.storagePriceTB}
            onChange={handleChange}
          />
          <Input
            label="Snowpipe File Overhead ($/1000 files)"
            id="snowpipeFileOverhead"
            name="snowpipeFileOverhead"
            type="number"
            step="0.01"
            value={settings.snowpipeFileOverhead}
            onChange={handleChange}
          />
          <Input
            label="Time Travel/Fail-safe Multiplier"
            id="timeTravelFailSafeMultiplier"
            name="timeTravelFailSafeMultiplier"
            type="number"
            step="0.1"
            value={settings.timeTravelFailSafeMultiplier}
            onChange={handleChange}
          />
          <Input
            label="Cloud Services Multiplier (%)"
            id="cloudServicesMultiplier"
            name="cloudServicesMultiplier"
            type="number"
            step="0.01"
            value={settings.cloudServicesMultiplier}
            onChange={handleChange}
            />
        </div>
      </div>
    </Card>
  );
};

export default GlobalSettingsComponent;
