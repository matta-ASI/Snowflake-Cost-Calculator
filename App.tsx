
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { GlobalSettings, IngestionPath, TotalCost } from './types';
import { DEFAULT_GLOBAL_SETTINGS } from './constants';
import { CostCalculator } from './services/costCalculator';
import { analyzeArchitectureDiagram } from './services/diagramAnalyzer';
import GlobalSettingsComponent from './components/GlobalSettingsComponent';
import IngestionPathCard from './components/IngestionPathCard';
import TotalCostSummary from './components/TotalCostSummary';
import IngestionPathFormModal from './components/IngestionPathFormModal';
import { PlusCircleIcon, UploadIcon } from './components/Icons';
import LoadingSpinner from './components/LoadingSpinner';

const App: React.FC = () => {
  const [globalSettings, setGlobalSettings] = useState<GlobalSettings>(DEFAULT_GLOBAL_SETTINGS);
  const [ingestionPaths, setIngestionPaths] = useState<IngestionPath[]>([]);
  const [totalCost, setTotalCost] = useState<TotalCost | null>(null);
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [editingPath, setEditingPath] = useState<IngestionPath | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);


  const calculateCosts = useCallback(() => {
    const calculator = new CostCalculator(globalSettings);
    const costs = calculator.calculateTotalCost(ingestionPaths);
    setTotalCost(costs);
  }, [globalSettings, ingestionPaths]);

  useEffect(() => {
    calculateCosts();
  }, [calculateCosts]);

  const handleSavePath = (path: IngestionPath) => {
    if (editingPath) {
      setIngestionPaths(ingestionPaths.map(p => p.id === path.id ? path : p));
    } else {
      setIngestionPaths([...ingestionPaths, { ...path, id: Date.now().toString() }]);
    }
    setEditingPath(null);
    setIsModalOpen(false);
  };
  
  const handleEditPath = (path: IngestionPath) => {
    setEditingPath(path);
    setIsModalOpen(true);
  };

  const handleDeletePath = (pathId: string) => {
    setIngestionPaths(ingestionPaths.filter(p => p.id !== pathId));
  };
  
  const handleAddNewPath = () => {
    setEditingPath(null);
    setIsModalOpen(true);
  };

  const handleDiagramUploadClick = () => {
    fileInputRef.current?.click();
  };

  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => {
        const result = (reader.result as string).split(',')[1];
        resolve(result);
      };
      reader.onerror = error => reject(error);
    });
  };

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsLoading(true);
    setErrorMessage(null);

    try {
      const imageBase64 = await fileToBase64(file);
      const mimeType = file.type;
      const extractedPaths = await analyzeArchitectureDiagram(imageBase64, mimeType);
      
      const newPaths = extractedPaths.map(path => ({
        ...path,
        id: `${Date.now()}-${Math.random()}`
      })) as IngestionPath[];

      setIngestionPaths(prev => [...prev, ...newPaths]);

    } catch (error) {
      console.error("Failed to analyze diagram:", error);
      setErrorMessage("Failed to analyze diagram. The model might not have been able to extract ingestion paths. Please check the console for more details.");
    } finally {
      setIsLoading(false);
      // Reset file input
      if(fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 text-gray-200 font-sans p-4 sm:p-6 lg:p-8">
      {isLoading && <LoadingSpinner />}
      <div className="max-w-7xl mx-auto">
        <header className="text-center mb-8">
          <h1 className="text-4xl sm:text-5xl font-extrabold text-snowflake-blue mb-2">Snowflake Ingestion Cost Estimator</h1>
          <p className="text-lg text-slate-400">Model and estimate your monthly data pipeline costs with precision.</p>
        </header>

        {errorMessage && (
            <div className="bg-red-900 border border-red-700 text-red-200 px-4 py-3 rounded-lg relative mb-6" role="alert">
                <strong className="font-bold">Error: </strong>
                <span className="block sm:inline">{errorMessage}</span>
                <span className="absolute top-0 bottom-0 right-0 px-4 py-3" onClick={() => setErrorMessage(null)}>
                    <svg className="fill-current h-6 w-6 text-red-500" role="button" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><title>Close</title><path d="M14.348 14.849a1.2 1.2 0 0 1-1.697 0L10 11.819l-2.651 3.029a1.2 1.2 0 1 1-1.697-1.697l2.758-3.15-2.759-3.152a1.2 1.2 0 1 1 1.697-1.697L10 8.183l2.651-3.031a1.2 1.2 0 1 1 1.697 1.697l-2.758 3.152 2.758 3.15a1.2 1.2 0 0 1 0 1.698z"/></svg>
                </span>
            </div>
        )}

        <main className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-8">
            <GlobalSettingsComponent settings={globalSettings} onSettingsChange={setGlobalSettings} />
            
            <div>
              <div className="flex flex-wrap justify-between items-center mb-4 gap-4">
                <h2 className="text-2xl font-bold text-gray-100">Ingestion Paths</h2>
                <div className="flex items-center gap-4">
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileChange}
                    className="hidden"
                    accept="image/*"
                  />
                  <button
                    onClick={handleDiagramUploadClick}
                    className="flex items-center gap-2 bg-slate-700 hover:bg-slate-600 text-white font-bold py-2 px-4 rounded-lg transition duration-300 transform hover:scale-105"
                  >
                    <UploadIcon />
                    Analyze Diagram
                  </button>
                  <button
                    onClick={handleAddNewPath}
                    className="flex items-center gap-2 bg-snowflake-blue hover:bg-blue-400 text-white font-bold py-2 px-4 rounded-lg transition duration-300 transform hover:scale-105"
                  >
                    <PlusCircleIcon />
                    Add Ingestion Path
                  </button>
                </div>
              </div>
              <div className="space-y-4">
                {ingestionPaths.length > 0 ? (
                  ingestionPaths.map(path => (
                    <IngestionPathCard 
                      key={path.id} 
                      path={path} 
                      onEdit={handleEditPath} 
                      onDelete={handleDeletePath}
                      totalCost={totalCost}
                    />
                  ))
                ) : (
                  <div className="text-center py-12 px-6 bg-slate-800 rounded-lg border-2 border-dashed border-slate-700">
                    <p className="text-slate-400">No ingestion paths added yet.</p>
                    <p className="text-slate-500 mt-2">Click "Add Ingestion Path" or "Analyze Diagram" to get started.</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          <aside className="lg:col-span-1">
             <TotalCostSummary totalCost={totalCost} />
          </aside>
        </main>
      </div>
      
      {isModalOpen && (
        <IngestionPathFormModal
          isOpen={isModalOpen}
          onClose={() => {
            setIsModalOpen(false);
            setEditingPath(null);
          }}
          onSave={handleSavePath}
          initialPath={editingPath}
        />
      )}
    </div>
  );
};

export default App;
