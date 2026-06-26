import React, { useEffect, useState } from "react";
import { Box, Button, CircularProgress, MenuItem, Stack, TextField } from "@mui/material";
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { createDanceClass } from '../../../redux/danceClassRelated/danceClassHandle';
import { resetState } from '../../../redux/danceClassRelated/danceClassSlice';
import { BlueButton } from "../../../components/buttonStyles";
import Popup from "../../../components/Popup";
import styled from "styled-components";

const DANCE_STYLES = ['拉丁舞', '芭蕾', '街舞', '中国舞', '爵士舞', '其他'];
const LEVELS = ['初级', '中级', '高级'];

const AddDanceClass = () => {
    const [danceClassName, setDanceClassName] = useState("");
    const [danceStyle, setDanceStyle] = useState("");
    const [level, setLevel] = useState("");

    const dispatch = useDispatch();
    const navigate = useNavigate();
    const { currentUser } = useSelector(state => state.user);
    const { response, error, loading } = useSelector(state => state.danceClass);

    const [showPopup, setShowPopup] = useState(false);
    const [message, setMessage] = useState("");

    const submitHandler = (event) => {
        event.preventDefault();
        dispatch(createDanceClass({
            danceClassName,
            danceStyle,
            level,
            adminID: currentUser._id,
        }));
    };

    useEffect(() => {
        if (response && response._id) {
            setMessage('班级创建成功');
            setShowPopup(true);
            dispatch(resetState());
            navigate(-1);
        } else if (response && response.message) {
            setMessage(response.message);
            setShowPopup(true);
            dispatch(resetState());
        } else if (error) {
            setMessage("网络错误");
            setShowPopup(true);
        }
    }, [response, error, dispatch, navigate]);

    return (
        <StyledContainer>
            <StyledBox>
                <form onSubmit={submitHandler}>
                    <Stack spacing={3}>
                        <TextField label="舞蹈班级名" variant="outlined" value={danceClassName}
                            onChange={(e) => setDanceClassName(e.target.value)} required />
                        <TextField label="舞种" select value={danceStyle}
                            onChange={(e) => setDanceStyle(e.target.value)} required>
                            {DANCE_STYLES.map(s => <MenuItem key={s} value={s}>{s}</MenuItem>)}
                        </TextField>
                        <TextField label="级别" select value={level}
                            onChange={(e) => setLevel(e.target.value)} required>
                            {LEVELS.map(l => <MenuItem key={l} value={l}>{l}</MenuItem>)}
                        </TextField>
                        <BlueButton fullWidth size="large" sx={{ mt: 3 }} variant="contained"
                            type="submit" disabled={loading}>
                            {loading ? <CircularProgress size={24} color="inherit" /> : "创建"}
                        </BlueButton>
                        <Button variant="outlined" onClick={() => navigate(-1)}>返回</Button>
                    </Stack>
                </form>
            </StyledBox>
            <Popup message={message} setShowPopup={setShowPopup} showPopup={showPopup} />
        </StyledContainer>
    );
};

export default AddDanceClass;

const StyledContainer = styled(Box)`flex: 1 1 auto; align-items: center; display: flex; justify-content: center;`;
const StyledBox = styled(Box)`max-width: 550px; padding: 50px 3rem; margin-top: 1rem; background-color: white; box-shadow: 0 0 10px rgba(0,0,0,0.2); border: 1px solid #ccc; border-radius: 4px;`;
