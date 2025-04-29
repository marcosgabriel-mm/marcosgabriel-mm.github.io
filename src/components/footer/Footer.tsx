import './Footer.css';
import logo from '../../assets/images/logo.png';

function Footer() {
  return (
    <footer id='footer' className="footer">
        <div className="footer__content">
          <div className="footer-information">
            <img 
                src={logo} 
                alt='Logo' 
                className='logo' 
                onClick={() => window.scrollTo({top: 0, behavior: 'smooth'})}
              />
          </div>
          <div className="footer-links">
              <div className="footer-links__explore">
                <h2>Explorar</h2>
                <a href="#about">Sobre</a>
                <a href="#projects">Projetos</a>
                <a href="#skills">Habilidades</a>
                <a href='#main-project'>Destaque</a>
                <a href="#contact">Contato</a>
              </div>
              <div className="footer-links__explore">
                <h2>Contato</h2>
                <a onClick={() => window.open('https://www.linkedin.com/in/marcos-gmesquita', '_blank')}>
                  <img src="https://cdn.jsdelivr.net/npm/simple-icons@v5/icons/linkedin.svg" alt="LinkedIn" className="footer-icon" />
                  LinkedIn
                </a>
                <a onClick={() => window.open('https://github.com/marcosgabriel-mm', '_blank')}>
                  <img src="https://cdn.jsdelivr.net/npm/simple-icons@v5/icons/github.svg" alt="GitHub" className="footer-icon" />
                  GitHub
                </a>
                <a onClick={() => window.open('https://mail.google.com/mail/?view=cm&fs=1&to=mgmesquitamauricio@gmail.com&su=Contato via site pessoal&body=Olá Marcos, gostaria de entrar em contato para...')}>
                  <img src="https://cdn.jsdelivr.net/npm/simple-icons@v5/icons/gmail.svg" alt="Email" className="footer-icon" />
                  E-mail
                </a>
              </div>
          </div>
        </div>
        <div className="footer__copyright">
          <hr />
          <p>© 2025 All rights reserved.</p>
        </div>
    </footer>
  );
}

export default Footer;