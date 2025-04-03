import './MainProject.css'

function MainProject() {
    const handleProjectClick = () => {
        window.open('https://github.com/seu-usuario/fichix', '_blank');
    };

    return (
        <div id='main-project' className='main-project' onClick={handleProjectClick}>
            <div className='main-project__image-container'>
                <img 
                    src='https://avatars.githubusercontent.com/u/87018862?v=4' 
                    alt='Screenshot do projeto Fichix' 
                    className='main-project__image'
                />
                <div className='main-project__overlay'></div>
            </div>
            
            <div className='main-project__content'>
                <div className='main-project__text'>
                    <h2>Fichix</h2>
                    <p className='main-project__description'>
                        Lorem ipsum dolor sit amet consectetur, adipisicing elit. Natus, nobis? 
                        Beatae laboriosam reprehenderit, ullam soluta illo necessitatibus nesciunt possimus.
                    </p>
                </div>
                <div className='tags'>
                    <span>Express</span>
                    <span>Rest</span>
                    <span>PostgreSql</span>
                    <span>NodeJs</span>
                </div>
                {/* <button className='main-project__button'>Ver projeto</button> */}
            </div>
        </div>
    );
}

export default MainProject;