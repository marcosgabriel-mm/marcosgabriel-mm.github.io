import './AboutMe.css'

function AboutMe() {
  return (
    <div id='about' className="about-me">
        <div className='about-me-text'>
            <h1>Sobre Mim</h1>
            <p>
                Lorem ipsum dolor sit amet consectetur adipisicing elit. Eum, commodi quam. Modi, cupiditate mollitia quia, minus laudantium repellendus repudiandae voluptatibus incidunt laborum obcaecati sit. Architecto eos eum dignissimos similique nulla.
                Iusto ab, mollitia, ut adipisci commodi qui eveniet, quos magni facere obcaecati velit amet impedit praesentium architecto voluptas temporibus deleniti aliquam vero voluptates eaque culpa! Nostrum odio minima repellendus minus!
                Iusto, et? Eum officia exercitationem iure numquam vel animi accusantium, perspiciatis dolorem molestiae? Hic quod suscipit nulla exercitationem rerum perferendis. Non quidem beatae at possimus ipsa accusantium adipisci autem molestiae!
            </p>
            <div className='row-buttons'>
                <button 
                  className='about-me-buttons' 
                  type='button'
                  onClick={() => {
                  const link = document.createElement('a');
                  link.href = 'src/assets/documents/Currículo Marcos Gabriel.pdf'; 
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