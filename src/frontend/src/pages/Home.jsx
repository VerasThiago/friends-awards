import React from 'react';
import { useNavigate } from 'react-router-dom';

const Home = ({ user, service, joinUrl }) => {
    const navigate = useNavigate();
    const isHost = user && user.is_admin;

    return (
        <div className="card animate-fade-in">
            <h1>{service.name}</h1>
            {isHost ? (
                <p>This computer is the <strong>host</strong>: it runs the show on the TV and doesn't vote.</p>
            ) : user ? (
                <p>Welcome, <strong>{user.name}</strong>!</p>
            ) : (
                <p>Welcome, Guest!</p>
            )}

            {isHost && joinUrl && service.status !== 'finished' && (
                <div className="join-box">
                    Friends join from their phones (same Wi-Fi) at
                    <div className="join-url">{joinUrl}</div>
                </div>
            )}

            {service.status === 'finished' ? (
                <div>
                    <h2>The Awards are Over!</h2>
                    <p>Check out the winners!</p>
                    <div className="button-row">
                        <button
                            onClick={() => navigate('/results')}
                            style={{ background: 'linear-gradient(45deg, #ff00cc, #3333ff)', border: 'none' }}
                        >
                            View Results 🏆
                        </button>
                        {service.archive_id && (
                            <button onClick={() => navigate(`/retrospective/${service.archive_id}`)}>
                                Play the Retrospective 🎬
                            </button>
                        )}
                        {isHost && <button onClick={() => navigate('/admin')}>Host Panel</button>}
                    </div>
                </div>
            ) : service.status === 'started' ? (
                <div>
                    <h2>Voting is Open!</h2>
                    {isHost ? (
                        <div className="button-row">
                            <button onClick={() => navigate('/voting')}>Show the Round on the TV</button>
                            <button onClick={() => navigate('/admin')}>Host Panel</button>
                        </div>
                    ) : (
                        <>
                            <p>Go cast your votes!</p>
                            <button onClick={() => navigate('/voting')}>Go to Voting</button>
                        </>
                    )}
                </div>
            ) : (
                <div>
                    <p>The awards haven't started yet.</p>
                    {isHost ? (
                        <button onClick={() => navigate('/admin')}>Set Up the Awards</button>
                    ) : (
                        <button disabled style={{ opacity: 0.5, cursor: 'not-allowed' }}>
                            Waiting for the Host to Start
                        </button>
                    )}
                </div>
            )}
        </div>
    );
};

export default Home;
