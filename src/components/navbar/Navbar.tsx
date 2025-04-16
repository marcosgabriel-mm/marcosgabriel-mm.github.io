import './Navbar.css'
import logo from '../../assets/images/logo.png'
import { useState } from 'react'

function NavBar() {
    const [menuOpen, setMenuOpen] = useState(false);

    const toggleMenu = () => {
        setMenuOpen(!menuOpen);
    };

    const closeMenu = () => {
        setMenuOpen(false);
    };

    return (
        <nav>
            <img 
                src={logo} 
                alt='Logo' 
                className='logo' 
                onClick={() => {
                    window.scrollTo({top: 0, behavior: 'smooth'});
                    closeMenu();
                }}
            />
            <div className={`hamburger ${menuOpen ? 'open' : ''}`} onClick={toggleMenu}>
                <div className="bar"></div>
                <div className="bar"></div>
                <div className="bar"></div>
            </div>
            <div className={`nav-links ${menuOpen ? 'active' : ''}`}> 
                <a href='#about' onClick={closeMenu}>Sobre</a>
                <a href='#skills' onClick={closeMenu}>Habilidades</a>
                <a href='#main-project' onClick={closeMenu}>Destaque</a>
                <a href='#projects' onClick={closeMenu}>Projetos</a>
                <a href='#footer' onClick={closeMenu}>Contato</a>
            </div>
        </nav>
    )
}

export default NavBar