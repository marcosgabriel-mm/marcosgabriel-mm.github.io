import './Navbar.css'
import logo from '../../assets/images/logo.png'

function NavBar() {

    return (
        <nav>
            <img 
                src={logo} 
                alt='Logo' 
                className='logo' 
                onClick={() => window.scrollTo({top: 0, behavior: 'smooth'})}
            />
            <div className='nav-links'> 
                <a href='#about'>Sobre</a>
                <a href='#skills'>Habilidades</a>
                <a href='#main-project'>Destaque</a>
                <a href='#projects'>Projetos</a>
                <a href='#footer'>Contato</a>
            </div>
        </nav>
    )

}

export default NavBar