import './Header.css';
import { useEffect, useState } from 'react';
import headerVideo from '../../assets/videos/VID-20240901-WA0053.mp4';

function Header() {
  const [text, setText] = useState('');
  const fullText = "Desenvolvedor Full Stack";
  
  useEffect(() => {
    let index = 0;
    setText('');
    const timer = setInterval(() => {
      if (index < fullText.length) {
        setText(fullText.substring(0, index + 1));
        index++;
      } else {
        clearInterval(timer);
      }
    }, 100);
    
    return () => clearInterval(timer);
  }, []);

  return (
    <header id='home'>
      <video 
        className='bg-video'
        autoPlay
        loop
        muted
        playsInline
        src={headerVideo}
      />
      <div className='header-text'>
        <div className="welcome-container">
          <h1 className="welcome-title">Bem-vindo! <span className="emoji-wave">👋</span></h1>
          <p className="typing-animation">{text}<span className="cursor">|</span></p>
          <div className="header-buttons">
            <a href="#projects" className="header-button">Ver Projetos</a>
            <a href="#footer" className="header-button outline">Contato</a>
          </div>
        </div>
      </div>
    </header>
  );
}

export default Header;