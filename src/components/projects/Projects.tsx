import { useEffect, useState } from 'react';
import ProjectsData from '../../mocks/projects.json';
import { Project } from '../../types/ProjectsTypes';
import './Projects.css';

function Projects() {
    const [allProjects, setAllProjects] = useState<Project[]>([]);
    const [displayedProjects, setDisplayedProjects] = useState<Project[]>([]);
    const [isActive, setIsActive] = useState(false);
    const [visibleCount, setVisibleCount] = useState(3);
    
    useEffect(() => {
        if (isActive) {
            setAllProjects(ProjectsData.frontend.projects);
        } else {
            setAllProjects(ProjectsData.backend.projects);
        }
    }, [isActive]);

    useEffect(() => {
        setDisplayedProjects(allProjects.slice(0, visibleCount));
    }, [allProjects, visibleCount]);

    const toggleProjects = () => {
        setIsActive(!isActive);
        setVisibleCount(3);
    };

    const showMoreProjects = () => {
        setVisibleCount(prevCount => Math.min(prevCount + 3, allProjects.length));
    };

    const hasMoreProjectsToShow = displayedProjects.length < allProjects.length;

    return (
        <div id="projects" className="projects">
            <div className='introdution'>
                <h1>Meus Projetos</h1>
                <p>Apresento uma seleção dos meus projetos pessoais, abrangendo tanto desenvolvimento backend quanto frontend. Para explorar cada projeto em detalhes, utilize o botão "Ver Projeto" disponível nos respectivos cards. Para alternar entre o tipo de projeto clique em "Ver Projetos Frontend"</p>
            </div>
            <div className='projects-list'>
                {displayedProjects.map((project) => (
                    <div className='card' key={project.id}>
                        <div className='image-placeholder'>
                            <img 
                                className='img-box' 
                                src={project.image} 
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
                {hasMoreProjectsToShow && (
                    <button
                        className='show-more-button'
                        onClick={showMoreProjects}
                    >
                        Mostrar Mais
                    </button>
                )}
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