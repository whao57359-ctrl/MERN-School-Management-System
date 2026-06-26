import React, { useEffect, useState } from "react";
import { Box, Button, CircularProgress, MenuItem, Stack, TextField } from "@mui/material";
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { createDanceAction } from '../../../redux/danceActionRelated/danceActionHandle';
import { resetState } from '../../../redux/danceActionRelated/danceActionSlice';
import { getAllSkillCategories } from '../../../redux/skillCategoryRelated/skillCategoryHandle';
import { BlueButton } from "../../../components/buttonStyles";
import Popup from "../../../components/Popup";
import styled from "styled-components";

const AddDanceAction = () => {
    const [actionName, setActionName] = useState("");
    const [icon, setIcon] = useState("💃");
    const [description, setDescription] = useState("");
    const [skillCategory, setSkillCategory] = useState("");
    const [difficulty, setDifficulty] = useState(1);
    const dispatch = useDispatch(); const navigate = useNavigate();
    const { currentUser } = useSelector(s => s.user);
    const { response, error, loading: aload } = useSelector(s => s.danceAction);
    const { skillCategoriesList } = useSelector(s => s.skillCategory);
    const [showPopup, setShowPopup] = useState(false); const [message, setMessage] = useState("");

    useEffect(() => { dispatch(getAllSkillCategories(currentUser._id)); }, [dispatch, currentUser._id]);

    const submitHandler = (e) => {
        e.preventDefault();
        dispatch(createDanceAction({ actionName, icon, description, skillCategory, difficulty, adminID: currentUser._id }));
    };

    useEffect(() => {
        if (response && response._id) { setMessage('动作创建成功'); setShowPopup(true); dispatch(resetState()); navigate(-1); }
        else if (response && response.message) { setMessage(response.message); setShowPopup(true); dispatch(resetState()); }
        else if (error) { setMessage("网络错误"); setShowPopup(true); }
    }, [response, error, dispatch, navigate]);

    return (
        <StyledContainer>
            <StyledBox>
                <form onSubmit={submitHandler}>
                    <Stack spacing={3}>
                        <TextField label="动作名称" value={actionName} onChange={(e) => setActionName(e.target.value)} required />
                        <TextField label="图标(emoji)" value={icon} onChange={(e) => setIcon(e.target.value)} />
                        <TextField label="动作描述" value={description} onChange={(e) => setDescription(e.target.value)} multiline rows={2} />
                        <TextField label="所属技能类别" select value={skillCategory}
                            onChange={(e) => setSkillCategory(e.target.value)} required>
                            {skillCategoriesList.map(s => <MenuItem key={s._id} value={s._id}>{s.skillName}</MenuItem>)}
                        </TextField>
                        <TextField label="难度 (1-5星)" type="number" value={difficulty}
                            onChange={(e) => setDifficulty(Number(e.target.value))}
                            InputProps={{ inputProps: { min: 1, max: 5 } }} required />
                        <BlueButton fullWidth size="large" variant="contained" type="submit" disabled={aload}>
                            {aload ? <CircularProgress size={24} color="inherit" /> : "创建"}
                        </BlueButton>
                        <Button variant="outlined" onClick={() => navigate(-1)}>返回</Button>
                    </Stack>
                </form>
            </StyledBox>
            <Popup message={message} setShowPopup={setShowPopup} showPopup={showPopup} />
        </StyledContainer>
    );
};
export default AddDanceAction;
const StyledContainer = styled(Box)`flex: 1 1 auto; align-items: center; display: flex; justify-content: center;`;
const StyledBox = styled(Box)`max-width: 550px; padding: 50px 3rem; margin-top: 1rem; background: white; box-shadow: 0 0 10px rgba(0,0,0,0.2); border: 1px solid #ccc; border-radius: 4px;`;
