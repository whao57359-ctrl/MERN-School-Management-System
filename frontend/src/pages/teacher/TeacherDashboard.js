import { useEffect, useState } from 'react';
import {
    CssBaseline,
    Box,
    Toolbar,
    List,
    Typography,
    Divider,
    IconButton,
    Drawer as MuiDrawer,
    useMediaQuery,
    useTheme,
} from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import TeacherSideBar from './TeacherSideBar';
import { Navigate, Route, Routes } from 'react-router-dom';
import Logout from '../Logout'
import AccountMenu from '../../components/AccountMenu';
import { AppBar, Drawer as DesktopDrawer } from '../../components/styles';
import StudentAttendance from '../admin/studentRelated/StudentAttendance';

import TeacherClassDetails from './TeacherClassDetails';
import TeacherComplain from './TeacherComplain';
import TeacherHomePage from './TeacherHomePage';
import TeacherProfile from './TeacherProfile';
import TeacherViewStudent from './TeacherViewStudent';
import StudentExamMarks from '../admin/studentRelated/StudentExamMarks';
import TrainingRecord from './TrainingRecord';
import PrivateLessonReportManager from '../../components/PrivateLessonReportManager';

const TeacherDashboard = () => {
    const [desktopOpen, setDesktopOpen] = useState(true);
    const [mobileOpen, setMobileOpen] = useState(false);
    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
    const toggleDesktopDrawer = () => {
        setDesktopOpen((previousOpen) => !previousOpen);
    };
    const handleMobileDrawerOpen = () => {
        setMobileOpen(true);
    };
    const handleMobileDrawerClose = () => {
        setMobileOpen(false);
    };

    useEffect(() => {
        if (!isMobile) {
            setMobileOpen(false);
        }
    }, [isMobile]);

    const drawerContent = (onNavigate) => (
        <>
            <Toolbar sx={styles.toolBarStyled}>
                {isMobile ? (
                    <IconButton onClick={handleMobileDrawerClose} aria-label="close drawer">
                        <ChevronLeftIcon />
                    </IconButton>
                ) : (
                    <IconButton onClick={toggleDesktopDrawer} aria-label="close drawer">
                        <ChevronLeftIcon />
                    </IconButton>
                )}
            </Toolbar>
            <Divider />
            <List component="nav" onClick={onNavigate}>
                <TeacherSideBar />
            </List>
        </>
    );

    return (
        <>
            <Box sx={{ display: 'flex' }}>
                <CssBaseline />
                <AppBar open={!isMobile && desktopOpen} position='absolute'>
                    <Toolbar sx={{ pr: { xs: 1, sm: '24px' } }}>
                        <IconButton
                            edge="start"
                            color="inherit"
                            aria-label="open drawer"
                            onClick={isMobile ? handleMobileDrawerOpen : toggleDesktopDrawer}
                            sx={{
                                marginRight: { xs: 1, sm: '36px' },
                                minWidth: 44,
                                minHeight: 44,
                                ...(!isMobile && desktopOpen && { display: 'none' }),
                            }}
                        >
                            <MenuIcon />
                        </IconButton>
                        <Typography
                            component="h1"
                            variant="h6"
                            color="inherit"
                            noWrap
                            sx={{ flexGrow: 1, fontSize: { xs: '1rem', sm: '1.25rem' } }}
                        >
                            老师工作台
                        </Typography>
                        <AccountMenu />
                    </Toolbar>
                </AppBar>
                <MuiDrawer
                    variant="temporary"
                    open={mobileOpen}
                    onClose={handleMobileDrawerClose}
                    ModalProps={{ keepMounted: true }}
                    sx={styles.mobileDrawer}
                >
                    {drawerContent(handleMobileDrawerClose)}
                </MuiDrawer>
                <DesktopDrawer
                    variant="permanent"
                    open={desktopOpen}
                    sx={styles.desktopDrawer}
                >
                    {drawerContent()}
                </DesktopDrawer>
                <Box component="main" sx={styles.boxStyled}>
                    <Toolbar />
                    <Routes>
                        <Route path="/" element={<TeacherHomePage />} />
                        <Route path='*' element={<Navigate to="/" />} />
                        <Route path="/Teacher/dashboard" element={<TeacherHomePage />} />
                        <Route path="/Teacher/profile" element={<TeacherProfile />} />

                        <Route path="/Teacher/complain" element={<TeacherComplain />} />

                        <Route path="/Teacher/class" element={<TeacherClassDetails />} />
                        <Route path="/Teacher/class/student/:id" element={<TeacherViewStudent />} />
                        <Route path="/Teacher/training-record" element={<TrainingRecord />} />
                        <Route path="/Teacher/private-lesson-reports" element={<PrivateLessonReportManager mode="teacher" />} />

                        <Route path="/Teacher/class/student/attendance/:studentID/:subjectID" element={<StudentAttendance situation="Subject" />} />
                        <Route path="/Teacher/class/student/marks/:studentID/:subjectID" element={<StudentExamMarks situation="Subject" />} />

                        <Route path="/logout" element={<Logout />} />
                    </Routes>
                </Box>
            </Box>
        </>
    );
}

export default TeacherDashboard

const styles = {
    boxStyled: {
        backgroundColor: (theme) =>
            theme.palette.mode === 'light'
                ? theme.palette.grey[100]
                : theme.palette.grey[900],
        flexGrow: 1,
        height: '100vh',
        overflow: 'auto',
        width: { xs: '100%', sm: 'auto' },
        minWidth: 0,
        px: { xs: 1, sm: 0 },
        position: 'relative',
        zIndex: 0,
    },
    toolBarStyled: {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'flex-end',
        px: [1],
    },
    mobileDrawer: {
        display: { xs: 'block', sm: 'none' },
        zIndex: (theme) => theme.zIndex.drawer + 2,
        '& .MuiDrawer-paper': {
            boxSizing: 'border-box',
            width: 240,
        },
    },
    desktopDrawer: {
        display: { xs: 'none', sm: 'block' },
    },
}
