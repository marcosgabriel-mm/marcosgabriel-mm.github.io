import './MainProject.css'
import recordumImage from '../../assets/images/Recordum.png';

function MainProject() {
    const handleProjectClick = () => {
        window.open('https://github.com/seu-usuario/fichix', '_blank');
    };

    return (
        <div id='main-project' className='main-project' onClick={handleProjectClick}>
            <div className='main-project__image-container'>
                <img 
                    src={recordumImage}
                    alt='Screenshot do projeto Fichix'
                    className='main-project__image'
                />
                <div className='main-project__overlay'></div>
            </div>
            
            <div className='main-project__content'>
                <div className='main-project__text'>
                    <h2>Recordum</h2>
                    <p className='main-project__description'>
                        Recordum é um projeto no qual tem por objetivo facilitar a manuseio de fichas de RPG de mesa, tendo em vista modificações assíncronas e síncronas, facilitando assim a interação e controle pelo narrador (mestre).
                    </p>
                </div>
                <div className='tags'>
                    <span>Express</span>
                    <span>Rest</span>
                    <span>PostgreSql</span>
                    <span>NodeJs</span>
                    <span>React</span>
                    <span>TypeScript</span>
                </div>
                {/* <button className='main-project__button'>Ver projeto</button> */}
            </div>
        </div>
    );
}

export default MainProject;