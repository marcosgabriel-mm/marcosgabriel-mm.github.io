import './Header.css';

function Header() {
  return (
    <header id='home'>
      <video 
        className='bg-video'
        autoPlay
        loop
        muted
        playsInline
        src='https://res.cloudinary.com/djksghat4/video/upload/v1633660004/Portfolio/BackgroundVideo'
        // src='src/assets/VID-20240901-WA0053.mp4'
      />
      <div className='header-text'>
        <h1>Hello, My Name is Marcos Gabriel</h1>
        <p>Lorem ipsum dolor sit amet, consectetur adipisicing elit. Cupiditate dolorem architecto dignissimos omnis voluptatibus adipisci. Error quod ea repellat! Doloremque nostrum modi quibusdam maxime odio, accusamus maiores eos vitae exercitationem?</p>
      </div>
    </header>
  );
}

export default Header;