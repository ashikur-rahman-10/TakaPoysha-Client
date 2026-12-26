import React from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import ErrorBoundary from "./Components/ErrorBoundary";
import Layout from "./Components/Layout";
import PrivateRoute from "./Components/PrivateRoute";
import Login from "./pages/Login/Login";
import EntryPage from "./pages/EntryPage/EntryPage";
import EntriesPage from "./pages/EntriesPage/EntriesPage";
import Settings from "./pages/Settings/Settings";
import About from "./pages/About/About";
import MonthReport from "./pages/MonthReport/MonthReport";
import YearReport from "./pages/YearReport/YearReport";
import Dashboard from "./pages/Dashboard/Dashboard";
import FamilyPage from "./pages/FamilyPage/FamilyPage";
import LoansPage from "./pages/LoansPage/LoansPage";

const App = () => {
    return (
        <ErrorBoundary>
            <Routes>
                <Route path="/login" element={<Login></Login>}></Route>
                <Route
                    path="/"
                    element={
                        <PrivateRoute>
                            <Layout></Layout>
                        </PrivateRoute>
                    }
                >
                    <Route index element={<Dashboard></Dashboard>}></Route>
                    <Route path="add" element={<EntryPage></EntryPage>}></Route>
                    <Route path="report/month" element={<MonthReport></MonthReport>}></Route>
                    <Route path="report/year" element={<YearReport></YearReport>}></Route>
                    <Route path="loans" element={<LoansPage></LoansPage>}></Route>
                    <Route path="family" element={<FamilyPage></FamilyPage>}></Route>
                    <Route path="entries" element={<EntriesPage></EntriesPage>}></Route>
                    <Route path="settings" element={<Settings></Settings>}></Route>
                    <Route path="about" element={<About></About>}></Route>
                </Route>
                <Route path="*" element={<Navigate to="/" replace></Navigate>}></Route>
            </Routes>
        </ErrorBoundary>
    );
};

export default App;
