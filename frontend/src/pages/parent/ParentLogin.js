import React, { useEffect, useState } from 'react';
import { Box, Button, CircularProgress, Stack, TextField, Typography } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { parentLogin, parentRegister } from '../../redux/parentRelated/parentHandle';
import { BlueButton } from '../../components/buttonStyles';
import Popup from '../../components/Popup';
import styled from 'styled-components';

const ParentLogin = () => {
    const [phone, setPhone] = useState('');
    const [password, setPassword] = useState('');
    const [name, setName] = useState('');
    const [isRegister, setIsRegister] = useState(false);
    const [showPopup, setShowPopup] = useState(false);
    const [message, setMessage] = useState('');

    const dispatch = useDispatch();
    const navigate = useNavigate();
    const { currentParent, loading, error, response } = useSelector(s => s.parent);

    const submitHandler = (e) => {
        e.preventDefault();
        if (isRegister) {
            // Note: adminID intentionally omitted — no admin context during public registration.
            // Parent created without school association. Admin can bind via dashboard later.
            dispatch(parentRegister({ name, phone, password }));
        } else {
            dispatch(parentLogin({ phone, password }));
        }
    };

    useEffect(() => {
        if (currentParent && currentParent._id) {
            navigate('/Parent/dashboard');
        }
    }, [currentParent, navigate]);

    useEffect(() => {
        if (response && response.message) {
            setMessage(response.message);
            setShowPopup(true);
            if (response.message === '该手机号已注册') setIsRegister(false);
        }
        if (error) { setMessage(error); setShowPopup(true); }
    }, [response, error]);

    return (
        <StyledContainer>
            <StyledBox>
                <Typography variant="h5" sx={{ mb: 3 }}>
                    {isRegister ? '家长注册' : '家长登录'}
                </Typography>
                <form onSubmit={submitHandler}>
                    <Stack spacing={3}>
                        {isRegister && (
                            <TextField label="姓名" value={name}
                                onChange={(e) => setName(e.target.value)} required />
                        )}
                        <TextField label="手机号" value={phone}
                            onChange={(e) => setPhone(e.target.value)} required />
                        <TextField label="密码" type="password" value={password}
                            onChange={(e) => setPassword(e.target.value)} required />
                        <BlueButton fullWidth size="large" variant="contained" type="submit" disabled={loading}>
                            {loading ? <CircularProgress size={24} color="inherit" /> : (isRegister ? '注册' : '登录')}
                        </BlueButton>
                        <Button variant="text" onClick={() => setIsRegister(!isRegister)}>
                            {isRegister ? '已有账号？去登录' : '没有账号？去注册'}
                        </Button>
                        <Button variant="outlined" onClick={() => navigate(-1)}>返回</Button>
                    </Stack>
                </form>
            </StyledBox>
            <Popup message={message} setShowPopup={setShowPopup} showPopup={showPopup} />
        </StyledContainer>
    );
};

export default ParentLogin;

const StyledContainer = styled(Box)`flex: 1; display: flex; align-items: center; justify-content: center; min-height: 100vh;`;
const StyledBox = styled(Box)`max-width: 400px; width: 100%; padding: 40px 2rem; background: white; box-shadow: 0 0 10px rgba(0,0,0,0.2); border-radius: 4px;`;
