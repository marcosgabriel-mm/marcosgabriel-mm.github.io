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
                <p>Lorem ipsum, dolor sit amet consectetur adipisicing elit. Sequi beatae maxime quisquam deserunt numquam blanditiis iste labore sed quae sint! Animi, natus maxime corrupti iusto nisi molestias earum nihil quasi. Lorem ipsum dolor sit, amet consectetur adipisicing elit. Corrupti, consequatur tenetur accusantium dicta exercitationem aspernatur odio tempora mollitia placeat quos cupiditate et a molestias, sapiente voluptatem omnis soluta facere eligendi.</p>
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