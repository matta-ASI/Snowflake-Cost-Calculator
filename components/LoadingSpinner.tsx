
import React from 'react';

const LoadingSpinner: React.FC = () => {
  return (
    <div className="fixed inset-0 bg-slate-900 bg-opacity-80 flex flex-col justify-center items-center z-50">
      <div className="animate-spin rounded-full h-16 w-16 border-t-4 border-b-4 border-snowflake-blue"></div>
      <p className="mt-4 text-white text-lg font-semibold">Analyzing your architecture diagram...</p>
      <p className="text-slate-400">This may take a few moments.</p>
    </div>
  );
};

export default LoadingSpinner;
