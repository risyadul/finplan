import React from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Layout } from './components/shared/Layout';
import Dashboard from './app/routes/Dashboard';
import InputMaster from './app/routes/InputMaster';
import OverviewMonthly from './app/routes/OverviewMonthly';
import OverviewYearly from './app/routes/OverviewYearly';
import SetupYear from './app/routes/SetupYear';
import Settings from './app/routes/Settings';

const App: React.FC = () => {
  return (
    <HashRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/input" element={<InputMaster />} />
          <Route path="/monthly" element={<OverviewMonthly />} />
          <Route path="/yearly" element={<OverviewYearly />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/setup/:year" element={<SetupYear />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </HashRouter>
  );
};

export default App;
