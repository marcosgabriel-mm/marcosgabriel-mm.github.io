import './AboutMe.css'
import curriculo from '../../assets/documents/Currículo Marcos Gabriel.pdf';

function AboutMe() {
  return (
    <div id='about' className="about-me">
        <div className='about-me-text'>
            <h1>Sobre Mim</h1>
              <div>
                <p>
                  Desenvolvedor especializado em back-end, sistemas embarcados e IoT, com foco na criação de soluções 
                  robustas e escaláveis. Apaixonado por arquitetura de software, APIs RESTful, microservices e 
                  bancos de dados relacionais e não-relacionais.
                </p>
                <p>
                  Atualmente na Residência em Software da Iuul, aperfeiçoando competências em desenvolvimento com 
                  Node.js, Python, PostgreSQL e Docker, seguindo metodologias ágeis e padrões de código limpo. <br /><br />
                </p>
                <p>
                  Contribuo também em um projeto inovador de Internet of Underground Things (IoUT) para agricultura 
                  inteligente, implementando sensores RFID para monitoramento do solo. Esta solução otimiza recursos 
                  hídricos e aumenta significativamente a produtividade agrícola através de análise de dados.
                </p>
              </div>
            <div className='row-buttons'>
                <button 
                  className='about-me-buttons' 
                  type='button'
                  onClick={() => {
                  const link = document.createElement('a');
                  link.href = curriculo;
                  link.download = 'Marcos_Gabriel.pdf';
                  document.body.appendChild(link);
                  link.click();
                  document.body.removeChild(link);
                  }}
                >
                  Baixar Currículo
                </button>
                <button 
                  className='about-me-buttons' 
                  type='button' 
                  onClick={() => window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' })}
                >
                  Entre em contato
                </button>
            </div>
        </div>
      <img className='about-me-img' src="https://avatars.githubusercontent.com/u/87018862?v=4" alt="Marcos Gabriel" />
    </div>
  );
}

export default AboutMe;