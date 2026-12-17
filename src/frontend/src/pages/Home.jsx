import React from 'react';
import { useNavigate } from 'react-router-dom';
import Avatar from '../components/Avatar';
import Icon from '../theme/Icon';
import { Marquee, Valance } from '../theme/Decor';

const Dots = () => <span className="rc-dots"><span>.</span><span>.</span><span>.</span></span>;

const Status = ({ icon, title, children }) => (
    <div className="rc-status">
        <div className="rc-status-icon"><Icon name={icon} size={28} stroke={1.5} /></div>
        <h2>{title}</h2>
        {children}
    </div>
);

const Home = ({ user, service, joinUrl }) => {
    const navigate = useNavigate();
    const isHost = user && user.is_admin;

    return (
        <div className="rc-home">
            <Valance />
            <div className="rc-kicker rc-rise" style={{ animationDelay: '0.3s' }}>
                {isHost ? 'Host · this computer runs the show' : 'Tonight'}
            </div>
            <Marquee className="rc-pop" style={{ animationDelay: '0.5s' }}>
                <h1>{service.name}</h1>
                {service.description && <p className="rc-plate-desc">{service.description}</p>}
            </Marquee>

            {user && !isHost && (
                <div className="rc-guest">
                    <Avatar person={user} size={64} className="rc-ring-gold" />
                    <div>
                        <div className="rc-kicker">On the guest list</div>
                        <div className="rc-guest-name">{user.name}</div>
                    </div>
                </div>
            )}

            {isHost && joinUrl && service.status !== 'finished' && (
                <div className="join-box">
                    <div className="rc-ticket-label"><Icon name="ticket" size={16} /> GUEST ENTRANCE · SAME WI-FI</div>
                    <div className="join-url">{joinUrl}</div>
                </div>
            )}

            {service.status === 'finished' ? (
                <Status icon="trophy" title="That's a wrap!">
                    <p>Every envelope has been opened.</p>
                    <div className="button-row">
                        <button className="rc-btn-gold" onClick={() => navigate('/results')}>
                            <Icon name="trophy" size={18} /> Hall of Fame
                        </button>
                        {service.archive_id && (
                            <button className="rc-btn-velvet" onClick={() => navigate(`/retrospective/${service.archive_id}`)}>
                                <Icon name="film" size={18} /> Play the Retrospective
                            </button>
                        )}
                        {isHost && <button onClick={() => navigate('/admin')}><Icon name="gear" size={18} /> Host Panel</button>}
                    </div>
                </Status>
            ) : service.status === 'started' ? (
                <Status icon="envelope" title="The envelopes are open">
                    {isHost ? (
                        <div className="button-row">
                            <button className="rc-btn-gold rc-pulse" onClick={() => navigate('/voting')}>
                                <Icon name="tv" size={18} /> Show the Stage
                            </button>
                            <button onClick={() => navigate('/admin')}><Icon name="gear" size={18} /> Host Panel</button>
                        </div>
                    ) : (
                        <>
                            <p>The nominees are waiting for your vote.</p>
                            <button className="rc-btn-gold rc-btn-big rc-pulse" onClick={() => navigate('/voting')}>
                                Cast your vote <Icon name="arrow" size={18} stroke={2.2} />
                            </button>
                        </>
                    )}
                </Status>
            ) : (
                <Status icon="clapper" title={<>The show starts soon<Dots /></>}>
                    {isHost ? (
                        <button className="rc-btn-gold rc-btn-big" onClick={() => navigate('/admin')}>
                            <Icon name="gear" size={18} /> Set Up the Awards
                        </button>
                    ) : (
                        <p>Grab a drink. The host will raise the curtain any minute.</p>
                    )}
                </Status>
            )}
        </div>
    );
};

export default Home;
