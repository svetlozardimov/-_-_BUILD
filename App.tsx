
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { FormState, CalculationResult } from './types';
import { useCalculation } from './hooks/useCalculation';
import { useTheme } from './hooks/useTheme';
import { saveStateToFile, exportToTxt, printOffer } from './services/fileService';
import Header from './components/Header';
import MainContent from './components/MainContent';
import Sidebar from './components/Sidebar';
import Results from './components/Results';
import PriceTableModal from './components/PriceTableModal';
import { INITIAL_FORM_STATE } from './constants';

const LOCAL_STORAGE_KEY = 'skCalculatorState_v6_react';

export default function App() {
  const [formState, setFormState] = useState<FormState>(INITIAL_FORM_STATE);
  const [isPriceTableOpen, setIsPriceTableOpen] = useState(false);
  const { theme, toggleTheme } = useTheme();
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  const calculationResult: CalculationResult = useCalculation(formState);

  useEffect(() => {
    const savedState = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (savedState) {
      try {
        const parsedState = JSON.parse(savedState);
        setFormState(prevState => ({ ...prevState, ...parsedState }));
      } catch (error) {
        console.error("Failed to parse saved state from localStorage", error);
        localStorage.removeItem(LOCAL_STORAGE_KEY);
      }
    }
  }, []);

  useEffect(() => {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(formState));
  }, [formState]);

  const handleInputChange = useCallback((id: keyof FormState, value: string | number | boolean) => {
    setFormState(prevState => {
      const newState = { ...prevState, [id]: value };
      
      // Reset dependent fields when their controller changes
      if (id === 'projectType') {
        newState.area = 0;
        newState.wallSections = 1;
        newState.additionalLength = 0;
      }
      if (id === 'hasComplexity' && !value) {
        newState.complexityPercentage = 0;
      }

      return newState;
    });
  }, []);
  
  const handleReset = useCallback(() => {
    if (window.confirm("Сигурни ли сте, че искате да изчистите всички полета?")) {
      setFormState(INITIAL_FORM_STATE);
    }
  }, []);

  const handleFileLoad = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const state = JSON.parse(e.target?.result as string);
        setFormState(prevState => ({...INITIAL_FORM_STATE, ...state}));
      } catch {
        alert('Грешка: Невалиден файл.');
      }
    };
    reader.readAsText(file);
    event.target.value = ''; 
  }, []);

  const toggleSidebar = useCallback(() => {
    setIsSidebarOpen(prev => !prev);
  }, []);

  const memoizedMainContent = useMemo(() => (
    <MainContent formState={formState} onInputChange={handleInputChange} />
  ), [formState, handleInputChange]);

  const memoizedSidebar = useMemo(() => (
    <Sidebar
      formState={formState}
      onInputChange={handleInputChange}
      onReset={handleReset}
      onSave={() => saveStateToFile(formState)}
      onFileLoad={handleFileLoad}
      onOpenPriceTable={() => setIsPriceTableOpen(true)}
    />
  ), [formState, handleInputChange, handleReset, handleFileLoad]);

  const memoizedResults = useMemo(() => (
     <Results
      result={calculationResult}
      formState={formState}
      onPrint={() => printOffer(formState, calculationResult)}
      onExport={() => exportToTxt(calculationResult.log, calculationResult.currentTotal, formState.objectName, formState.currencyDisplay)}
    />
  ), [calculationResult, formState]);

  return (
    <div className="min-h-screen bg-bunker-50 dark:bg-bunker-950 text-bunker-800 dark:text-bunker-200 font-sans transition-colors duration-300">
      <Header theme={theme} toggleTheme={toggleTheme} isSidebarOpen={isSidebarOpen} toggleSidebar={toggleSidebar} />

      <main className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className={`${isSidebarOpen ? 'lg:col-span-2' : 'lg:col-span-3'} space-y-8`}>
            {memoizedMainContent}
            {memoizedResults}
          </div>
          {isSidebarOpen && (
            <div className="lg:col-span-1">
              {memoizedSidebar}
            </div>
          )}
        </div>
      </main>

      <footer className="text-center py-6 text-sm text-bunker-500 dark:text-bunker-400">
        <p>© {new Date().getFullYear()} Калкулатор СК. Всички права запазени.</p>
      </footer>

      <PriceTableModal isOpen={isPriceTableOpen} onClose={() => setIsPriceTableOpen(false)} />
    </div>
  );
}