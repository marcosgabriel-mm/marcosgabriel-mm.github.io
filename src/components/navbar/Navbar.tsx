import './Navbar.css'

function NavBar() {

    return (
        <nav>
            <h1>Logo</h1>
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