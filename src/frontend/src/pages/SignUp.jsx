import React, { useState } from 'react';
import { registerUser } from '../api';
import { useNavigate } from 'react-router-dom';
import Icon from '../theme/Icon';
import { Flashes, RedCarpet, Sunburst, Valance } from '../theme/Decor';

const SignUp = ({ onLogin, service }) => {
    const [name, setName] = useState('');
    const [photo, setPhoto] = useState('');
    const [error, setError] = useState('');
    const [arriving, setArriving] = useState(false);
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!photo) {
            setError('Add your photo for the press pass first.');
            return;
        }
        setArriving(true);
        try {
            const user = await registerUser(name, photo);
            onLogin(user);
            navigate('/');
        } catch (err) {
            setError(err.message);
            setArriving(false);
        }
    };

    const onPhoto = (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onloadend = () => {
            setPhoto(reader.result);
            setError('');
        };
        reader.readAsDataURL(file);
    };

    return (
        <div className="rc-join">
            <Valance />
            <div className="rc-join-head">
                <Sunburst />
                <div className="rc-kicker rc-rise" style={{ animationDelay: '0.5s' }}>You're invited to</div>
                <h1 className="rc-zoom" style={{ animationDelay: '0.7s' }}>{service?.name || 'Friends Awards'}</h1>
                <div className="rc-join-sub rc-rise" style={{ animationDelay: '1s' }}>Walk the red carpet</div>
            </div>

            <form onSubmit={handleSubmit}>
                <label className="rc-presspass" htmlFor="photo-upload" title="Choose your photo">
                    <span className="rc-presspass-clip" />
                    <div className="rc-presspass-photo">
                        {photo ? (
                            <img key={photo} src={photo} alt="Your photo" />
                        ) : (
                            <>
                                <Icon name="camera" size={34} stroke={1.4} />
                                Add your photo
                            </>
                        )}
                    </div>
                    <div className="rc-presspass-label">PRESS PASS</div>
                    {photo && <Flashes key={photo} />}
                </label>
                <input
                    type="file"
                    id="photo-upload"
                    accept="image/*"
                    capture="user"
                    hidden
                    onChange={onPhoto}
                />

                <div className="rc-rise" style={{ animationDelay: '1.4s' }}>
                    <input
                        type="text"
                        placeholder="Your name, as it goes on the ballot"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        required
                    />
                    {error && <p className="error-text" role="alert">{error}</p>}
                    <button type="submit" className="rc-btn-gold rc-btn-big rc-btn-wide" disabled={arriving}>
                        {arriving ? 'Arriving…' : <>Arrive <Icon name="arrow" size={18} stroke={2.2} /></>}
                    </button>
                </div>
            </form>

            <RedCarpet />
        </div>
    );
};

export default SignUp;
