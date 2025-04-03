import NavBar from './components/navbar/Navbar'
import Header from './components/header/Header'
import AboutMe from './components/about/AboutMe'
import Footer from './components/footer/Footer'
import Projects from './components/projects/Projects'
import MainProject from './components/mainProject/MainProject'
import Skills from './components/skills/Skills'

function App() {
  return (
    <>
      <NavBar />
      <Header />
      <AboutMe />
      <Skills />
      <MainProject />
      <Projects />
      <Footer />
    </>
  )
}

export default App