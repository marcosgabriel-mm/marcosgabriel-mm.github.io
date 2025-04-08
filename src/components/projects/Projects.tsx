import { useEffect, useState } from 'react';
import ProjectsData from '../../mocks/projects.json';
import { Project } from '../../types/ProjectsTypes';
import './Projects.css';

import shopSphereImg from '../../assets/images/ShopSphere.png';
import taskflowImg from '../../assets/images/Taskflow.png';
import iuulImg from '../../assets/images/IUUL.png';
import nlwImg from '../../assets/images/NLW.png';

const projectImages = {
    'src/assets/images/ShopSphere.png': shopSphereImg,
    'src/assets/images/Taskflow.png': taskflowImg,
    'src/assets/images/IUUL.png': iuulImg,
    'src/assets/images/NLW.png': nlwImg,
  };

function Projects() {

    const [projects, setProjects] = useState<Project[]>([]);
    const [isActive, setIsActive] = useState(false);

    useEffect(() => {
        if (isActive) {
            setProjects(ProjectsData.frontend.projects);
        } else {
            setProjects(ProjectsData.backend.projects);
        }
    }, [isActive]);

    const toggleProjects = () => {
        setIsActive(!isActive);
    };

    return (
        <div id="projects" className="projects">
            <div className='introdution'>
                <h1>Meus Projetos</h1>
                <p>Apresento uma seleção dos meus projetos pessoais, abrangendo tanto desenvolvimento backend quanto frontend. Para explorar cada projeto em detalhes, utilize o botão "Ver Projeto" disponível nos respectivos cards. Para alternar entre o tipo de projeto clique em "Ver Projetos Frontend"</p>
            </div>
            <div className='projects-list'>
                {projects.map((project) => (
                    <div className='card' key={project.id}>
                        <div className='image-placeholder'>
                            <img 
                                className='img-box' 
                                src={projectImages[project.image as keyof typeof projectImages]} 
                                alt={project.title} 
                            />
                        </div>
                        <div className='card-info'>
                            <div className='card-text'>
                                <h2>{project.title}</h2>
                                <p>{project.description}</p>
                            </div>
                            <div className='tags'>
                                {project.tags.map((tag, index) => (
                                    <span key={index}>{tag}</span>
                                ))}
                            </div>
                            <div className='actions'>
                                <button 
                                    className='actions-button' 
                                    type='button'
                                    onClick={() => window.open(project.projectUrl, '_blank')}
                                >Ver Projeto</button>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
            <div className='projects-toggle'>
                <button 
                    className={`toggle-button ${isActive ? 'active' : ''}`} 
                    onClick={toggleProjects}
                >
                    {isActive ? 'Ver Projetos Backend' : 'Ver Projetos Frontend'}
                </button>
            </div>
        </div>
    );
}

export default Projects;