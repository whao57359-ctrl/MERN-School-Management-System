import React, { useEffect, useState } from "react";
import { Box, Button, CircularProgress, MenuItem, Stack, TextField } from "@mui/material";
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { createSkillCategory } from '../../../redux/skillCategoryRelated/skillCategoryHandle';
import { resetState } from '../../../redux/skillCategoryRelated/skillCategorySlice';
import { BlueButton } from "../../../components/buttonStyles";
import Popup from "../../../components/Popup";
import styled from "styled-components";

const SKILLS = ['体能', '软开', '协调', '动作', '表现力'];

const AddSkillCategory = () => {
    const [skillName, setSkillName] = useState("");
    const [description, setDescription] = useState("");
    const dispatch = useDispatch(); const navigate = useNavigate();
    const { currentUser } = useSelector(s => s.user);
    const { response, error, loading } = useSelector(s => s.skillCategory);
    const [showPopup, setShowPopup] = useState(false); const [message, setMessage] = useState("");

    const submitHandler = (e) => {
        e.preventDefault();
        dispatch(createSkillCategory({ skillName, description, adminID: currentUser._id }));
    };

    useEffect(() => {
        if (response && response._id) { setMessage('创建成功'); setShowPopup(true); dispatch(resetState()); navigate(-1); }
        else if (response && response.message) { setMessage(response.message); setShowPopup(true); dispatch(resetState()); }
        else if (error) { setMessage("网络错误"); setShowPopup(true); }
    }, [response, error, dispatch, navigate]);

    return (
        <StyledContainer>
            <StyledBox>
                <form onSubmit={submitHandler}>
                    <Stack spacing={3}>
                        <TextField label="技能类别" select value={skillName}
                            onChange={(e) => setSkillName(e.target.value)} required>
                            {SKILLS.map(s => <MenuItem key={s} value={s}>{s}</MenuItem>)}
                        </TextField>
                        <TextField label="描述" variant="outlined" value={description}
                            onChange={(e) => setDescription(e.target.value)} multiline rows={3} />
                        <BlueButton fullWidth size="large" variant="contained" type="submit" disabled={loading}>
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
export default AddSkillCategory;
const StyledContainer = styled(Box)`flex: 1 1 auto; align-items: center; display: flex; justify-content: center;`;
const StyledBox = styled(Box)`max-width: 550px; padding: 50px 3rem; margin-top: 1rem; background: white; box-shadow: 0 0 10px rgba(0,0,0,0.2); border: 1px solid #ccc; border-radius: 4px;`;
