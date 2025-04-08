import './Skills.css'
import skillsData from '../../mocks/skills.json';

function Skills() {
    const renderSkills = () => {
        return skillsData.map((skill, index) => (
            <div className='skills__content__row' key={index}>
                <img src={skill.image} alt={skill.name} className='skill__image' />
                <p>{skill.name}</p>
            </div>
        ));
    };

    return(
        <div className="skills" id="skills">
            <div className="skills__introduction">
                <h2>Minhas Habilidades</h2>
                <p>
                    Aqui estão algumas das tecnologias e ferramentas com as quais tenho experiência. Estou sempre aprendendo e me atualizando para oferecer as melhores soluções.
                </p>
            </div>
            <div className='skills__animation-container'>
                <div className='skills__content'>
                    {renderSkills()}
                    {renderSkills()}
                </div>
            </div>
        </div>
    );
}

export default Skills;