import { Navigate, Route, Routes } from "react-router-dom";
import Layout from "./components/Layout";
import HomePage from "./pages/HomePage";
import MusicPage from "./pages/MusicPage";
import ReelsPage from "./pages/ReelsPage";
import SermonsPage from "./pages/SermonsPage";
import BooksPage from "./pages/BooksPage";
import ExplorePage from "./pages/ExplorePage";
import LibraryPage from "./pages/LibraryPage";
import ProfilePage from "./pages/ProfilePage";
import AuthPage from "./pages/AuthPage";
import ChurchDashboard from "./pages/ChurchDashboard";
import AdminDashboard from "./pages/AdminDashboard";
import ProtectedRoute from "./components/ProtectedRoute";
import { NotFoundPage } from "./pages/NotFoundPage";
export default function App() {
    return (<Routes>
      <Route path="/auth" element={<AuthPage />}/>
      <Route element={<Layout />}>
        <Route path="/" element={<HomePage />}/>
        <Route path="/music" element={<MusicPage />}/>
        <Route path="/reels" element={<ReelsPage />}/>
        <Route path="/sermons" element={<SermonsPage />}/>
        <Route path="/books" element={<BooksPage />}/>
        <Route path="/explore" element={<ExplorePage />}/>
        <Route path="/library" element={<ProtectedRoute><LibraryPage /></ProtectedRoute>}/>
        <Route path="/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>}/>
        <Route path="/church" element={<ProtectedRoute roles={["CHURCH_OWNER", "CHURCH_ADMIN", "CHURCH_EDITOR", "CHURCH_CONTENT_MANAGER", "PLATFORM_ADMIN", "SUPER_ADMIN"]}><ChurchDashboard /></ProtectedRoute>}/>
        <Route path="/admin" element={<ProtectedRoute roles={["PLATFORM_ADMIN", "SUPER_ADMIN"]}><AdminDashboard /></ProtectedRoute>}/>
      </Route>
      <Route path="*" element={<NotFoundPage />}/>
    </Routes>);
}
