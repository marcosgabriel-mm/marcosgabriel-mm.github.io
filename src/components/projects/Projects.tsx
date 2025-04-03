import { useEffect, useState } from 'react';
import mockProjects from '../../mocks/projects.json';

import { Project } from '../../types/ProjectsTypes';
import './Projects.css';

function Projects() {

    const [projects, setProjects] = useState<Project[]>([]);

    useEffect(() => {
        setProjects(mockProjects);
    }, []);

    return (
        <div id="projects" className="projects">
            <div className='introdution'>
                <h1>My Projects</h1>
                <p>Lorem ipsum dolor sit amet consectetur adipisicing elit. Quisquam harum sit ad quam commodi quaerat quo a qui, amet facilis repellat accusantium minima reprehenderit minus magni doloribus repellendus ea molestias. Lorem ipsum dolor sit amet consectetur adipisicing elit. Earum necessitatibus in rerum distinctio, quo voluptatem vitae, accusantium rem asperiores voluptas, error dicta repudiandae facilis suscipit? Ex alias aspernatur ipsam blanditiis.</p>
            </div>
            <div className='projects-list'>
                {projects.map((project) => (
                    <div className='card'>
                        <div className='image-placeholder'>
                            <img className='img-box' src={project.image} alt="Projeto 1" />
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
        </div>
    );
}

export default Projects;