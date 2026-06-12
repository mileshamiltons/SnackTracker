import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Navbar from './components/Navbar'
import Home from './pages/Home'
import Search from './pages/Search'
import SnackDetail from './pages/SnackDetail'
import Login from './pages/Login'
import Register from './pages/Register'
import Profile from './pages/Profile'

export default function App() {
  return (
    <BrowserRouter>
      <Navbar />
      <main className="container">
        <Routes>
          <Route path="/"                    element={<Home />} />
          <Route path="/search"              element={<Search />} />
          <Route path="/snack/:barcode"      element={<SnackDetail />} />
          <Route path="/login"               element={<Login />} />
          <Route path="/register"            element={<Register />} />
          <Route path="/profile/:username"   element={<Profile />} />
        </Routes>
      </main>
    </BrowserRouter>
  )
}
