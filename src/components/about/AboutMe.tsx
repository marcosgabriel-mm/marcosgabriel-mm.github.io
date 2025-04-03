import './AboutMe.css'

function AboutMe() {
  return (
    <div id='about' className="about-me">
        <div className='about-me-text'>
            <h1>Sobre Mim</h1>
            <p>
                Lorem ipsum dolor sit amet, consectetur adipiscing elit. Suspendisse varius enim in eros elementum tristique. Duis cursus, mi quis viverra ornare, eros dolor interdum nulla, ut commodo diam libero vitae erat. Lorem ipsum dolor sit amet consectetur, adipisicing elit. Vitae perferendis vero aliquam illum optio, nihil expedita voluptas aliquid rem est exercitationem sunt, libero accusamus omnis, voluptatibus id laudantium explicabo. Sed.
            </p>
            <div className='row-buttons'>
                <button className='about-me-buttons' type='button'>Download Resume</button>
                <button className='about-me-buttons' type='button'>Contact Me</button>
            </div>
        </div>
      <img className='about-me-img' src="https://avatars.githubusercontent.com/u/87018862?v=4" alt="Marcos Gabriel" />
    </div>
  );
}

export default AboutMe;