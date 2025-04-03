import './Footer.css';

function Footer() {
  return (
    <footer id='footer' className="footer">
        <div className="footer__content">
          <div className="footer-information">
              <h1>Logo</h1>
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
                <a href='#'>LinkedIn</a>
                <a href='#'>GitHub</a>
                <a href='#'>E-mail</a>
              </div>
          </div>
        </div>
        <div className="footer__copyright">
          <hr />
          <p>© 2023 All rights reserved.</p>
        </div>
    </footer>
  );
}

export default Footer;