import { useEffect, useState } from 'react';
import axios from 'axios';
import { useDispatch, useSelector } from 'react-redux';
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
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import Logout from '../Logout'
import AccountMenu from '../../components/AccountMenu';
import { AppBar, Drawer as DesktopDrawer } from '../../components/styles';
import StudentAttendance from '../admin/studentRelated/StudentAttendance';

import TeacherClassDetails from './TeacherClassDetails';
import TeacherClassesPage from './TeacherClassesPage';
import TeacherComplain from './TeacherComplain';
import TeacherHomePage from './TeacherHomePage';
import TeacherProfile from './TeacherProfile';
import TeacherViewStudent from './TeacherViewStudent';
import StudentExamMarks from '../admin/studentRelated/StudentExamMarks';
import TrainingRecord from './TrainingRecord';
import PrivateLessonReportManager from '../../components/PrivateLessonReportManager';
import {
    TeacherGrowthPage,
    TeacherMobileBottomNav,
    teacherMobileTokens,
    useMobileKeyboardOpen,
} from './TeacherMobileShell';
import { authLogout } from '../../redux/userRelated/userSlice';

const TeacherDashboard = () => {
    const [desktopOpen, setDesktopOpen] = useState(true);
    const [mobileOpen, setMobileOpen] = useState(false);
    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
    const location = useLocation();
    const navigate = useNavigate();
    const dispatch = useDispatch();
    const { currentUser } = useSelector((state) => state.user);
    const mobileKeyboardOpen = useMobileKeyboardOpen(isMobile);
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

    useEffect(() => {
        if (typeof window !== 'undefined') {
            window.scrollTo({ top: 0, behavior: 'auto' });
        }
    }, [location.pathname]);

    useEffect(() => {
        if (currentUser && !currentUser.token) {
            dispatch(authLogout());
        }
    }, [currentUser, dispatch]);

    useEffect(() => {
        const interceptorId = axios.interceptors.response.use(
            (response) => response,
            (error) => {
                if (error?.response?.status === 401 && location.pathname.startsWith('/Teacher')) {
                    dispatch(authLogout());
                    navigate('/Teacherlogin', {
                        replace: true,
                        state: { reason: 'session-expired', from: `${location.pathname}${location.search}` },
                    });
                }
                return Promise.reject(error);
            }
        );
        return () => axios.interceptors.response.eject(interceptorId);
    }, [dispatch, location.pathname, location.search, navigate]);

    if (!currentUser?.token) {
        return <Navigate to="/Teacherlogin" replace state={{ reason: 'session-expired', from: `${location.pathname}${location.search}` }} />;
    }

    const drawerContent = (onNavigate) => (
        <>
            <Toolbar sx={styles.toolBarStyled}>
                {isMobile ? (
                    <IconButton onClick={handleMobileDrawerClose} aria-label="关闭菜单">
                        <ChevronLeftIcon />
                    </IconButton>
                ) : (
                    <IconButton onClick={toggleDesktopDrawer} aria-label="收起菜单">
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
                <AppBar
                    open={!isMobile && desktopOpen}
                    position='absolute'
                    sx={{ display: { xs: 'none', sm: 'block' } }}
                >
                    <Toolbar sx={{ pr: { xs: 1, sm: '24px' } }}>
                        <IconButton
                            edge="start"
                            color="inherit"
                            aria-label="打开菜单"
                            onClick={isMobile ? handleMobileDrawerOpen : toggleDesktopDrawer}
                            sx={{
                                marginRight: { xs: 1, sm: '36px' },
                                minWidth: 44,
                                minHeight: 44,
                                ...(isMobile && { display: 'none' }),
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
                    {isMobile ? null : <Toolbar />}
                    <Routes>
                        <Route path="/" element={<TeacherHomePage />} />
                        <Route path='*' element={<Navigate to="/" />} />
                        <Route path="/Teacher/dashboard" element={<TeacherHomePage />} />
                        <Route path="/Teacher/profile" element={<TeacherProfile />} />

                        <Route path="/Teacher/complain" element={<TeacherComplain />} />

                        <Route path="/Teacher/class" element={<TeacherClassDetails />} />
                        <Route path="/Teacher/classes" element={<TeacherClassesPage />} />
                        <Route path="/Teacher/class/student/:id" element={<TeacherViewStudent />} />
                        <Route path="/Teacher/growth" element={<TeacherGrowthPage />} />
                        <Route path="/Teacher/training-record" element={<TrainingRecord />} />
                        <Route path="/Teacher/private-lesson-reports" element={<PrivateLessonReportManager mode="teacher" />} />

                        <Route path="/Teacher/class/student/attendance/:studentID/:subjectID" element={<StudentAttendance situation="Subject" />} />
                        <Route path="/Teacher/class/student/marks/:studentID/:subjectID" element={<StudentExamMarks situation="Subject" />} />

                        <Route path="/logout" element={<Logout />} />
                    </Routes>
                </Box>
                {isMobile ? (
                    <TeacherMobileBottomNav
                        pathname={location.pathname}
                        onNavigate={navigate}
                        hidden={mobileKeyboardOpen}
                    />
                ) : null}
            </Box>
        </>
    );
}

export default TeacherDashboard

const styles = {
    boxStyled: {
        backgroundColor: (theme) => ({
            xs: teacherMobileTokens.colors.background,
            sm: theme.palette.mode === 'light'
                ? theme.palette.grey[100]
                : theme.palette.grey[900],
        }),
        flexGrow: 1,
        height: { xs: '100dvh', sm: '100vh' },
        overflow: 'auto',
        width: { xs: '100%', sm: 'auto' },
        minWidth: 0,
        px: { xs: 1, sm: 0 },
        pt: { xs: 'env(safe-area-inset-top)', sm: 0 },
        pb: { xs: 'calc(76px + env(safe-area-inset-bottom))', sm: 0 },
        fontFamily: { xs: teacherMobileTokens.fontFamily, sm: undefined },
        WebkitOverflowScrolling: 'touch',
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
