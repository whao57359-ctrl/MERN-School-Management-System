import { useState, useEffect } from 'react';
import { Box, Button, CssBaseline, IconButton, Toolbar, Typography } from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import { Navigate, Route, Routes } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { setSelectedStudentId } from '../../redux/parentRelated/parentSlice';
import { AppBar, Drawer } from '../../components/styles';
import ParentSideBar from './ParentSideBar';
import ParentHomePage from './ParentHomePage';
import AttendanceChart from './AttendanceChart';
import SkillReport from './SkillReport';
import ActionProgress from './ActionProgress';
import Logout from '../Logout';

const ParentDashboard = () => {
    const [open, setOpen] = useState(true);
    const dispatch = useDispatch();
    const { currentParent, selectedStudentId } = useSelector(s => s.parent);

    // auto-select first child on mount
    useEffect(() => {
        if (currentParent?.children?.length > 0 && !selectedStudentId) {
            const firstId = currentParent.children[0].student?._id || currentParent.children[0].student;
            dispatch(setSelectedStudentId(firstId));
        }
    }, [currentParent, selectedStudentId, dispatch]);

    const children = currentParent?.children || [];
    const getChildName = (c, i) => c.student?.name || `学员${i + 1}`;
    const getChildId = (c) => c.student?._id || c.student;

    return (
        <Box sx={{ display: 'flex' }}>
            <CssBaseline />
            <AppBar position="fixed" open={open}>
                <Toolbar>
                    <IconButton color="inherit" onClick={() => setOpen(!open)} edge="start" sx={{ mr: 2 }}>
                        {open ? <ChevronLeftIcon /> : <MenuIcon />}
                    </IconButton>
                    <Typography variant="h6" noWrap component="div" sx={{ mr: 2 }}>家长中心</Typography>
                    {children.length > 1 && children.map((c, i) => (
                        <Button key={getChildId(c)} size="small" variant={selectedStudentId === getChildId(c) ? 'contained' : 'outlined'}
                            onClick={() => dispatch(setSelectedStudentId(getChildId(c)))}
                            sx={{ color: 'white', borderColor: 'rgba(255,255,255,0.5)', mr: 1 }}>
                            {getChildName(c, i)}
                        </Button>
                    ))}
                </Toolbar>
            </AppBar>
            <ParentSideBar />
            <Box component="main" sx={{ flexGrow: 1, p: 3, mt: 8 }}>
                <Routes>
                    <Route path="*" element={<Navigate to="/dashboard" />} />
                    <Route path="/dashboard" element={<ParentHomePage />} />
                    <Route path="/attendance" element={<AttendanceChart />} />
                    <Route path="/skills" element={<SkillReport />} />
                    <Route path="/actions" element={<ActionProgress />} />
                </Routes>
            </Box>
        </Box>
    );
};

export default ParentDashboard;
