import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Alert, Button, Grid, Box, Typography, Paper, Checkbox, FormControlLabel, TextField, CssBaseline, IconButton, InputAdornment, CircularProgress, Backdrop, Stack } from '@mui/material';
import { createTheme, ThemeProvider } from '@mui/material/styles';
import { Visibility, VisibilityOff } from '@mui/icons-material';
import bgpic from "../assets/designlogin.jpg"
import { LightPurpleButton } from '../components/buttonStyles';
import styled from 'styled-components';
import { loginUser } from '../redux/userRelated/userHandle';
import Popup from '../components/Popup';
import { isPublicAuthEntryDisabled } from '../config/publicAuthEntry';
import { teacherMobileContextCapsuleSx, teacherMobilePrimaryButtonSx, teacherMobileSecondaryButtonSx, teacherMobileTokens, TeacherStateNotice } from './teacher/TeacherMobileShell';

const defaultTheme = createTheme();

const LoginPage = ({ role }) => {

    const dispatch = useDispatch()
    const navigate = useNavigate()
    const location = useLocation()

    const { status, currentUser, response, error, currentRole } = useSelector(state => state.user);;

    const [toggle, setToggle] = useState(false)
    const [guestLoader, setGuestLoader] = useState(false)
    const [loader, setLoader] = useState(false)
    const [showPopup, setShowPopup] = useState(false);
    const [message, setMessage] = useState("");
    const sessionExpired = location.state?.reason === 'session-expired';

    const [emailError, setEmailError] = useState(false);
    const [passwordError, setPasswordError] = useState(false);
    const [rollNumberError, setRollNumberError] = useState(false);
    const [studentNameError, setStudentNameError] = useState(false);

    const handleSubmit = (event) => {
        event.preventDefault();

        if (role === "Student") {
            const rollNum = event.target.rollNumber.value;
            const studentName = event.target.studentName.value;
            const password = event.target.password.value;

            if (!rollNum || !studentName || !password) {
                if (!rollNum) setRollNumberError(true);
                if (!studentName) setStudentNameError(true);
                if (!password) setPasswordError(true);
                return;
            }
            const fields = { rollNum, studentName, password }
            setLoader(true)
            dispatch(loginUser(fields, role))
        }

        else {
            const email = event.target.email.value;
            const password = event.target.password.value;

            if (!email || !password) {
                if (!email) setEmailError(true);
                if (!password) setPasswordError(true);
                return;
            }

            const fields = { email, password }
            setLoader(true)
            dispatch(loginUser(fields, role))
        }
    };

    const handleInputChange = (event) => {
        const { name } = event.target;
        if (name === 'email') setEmailError(false);
        if (name === 'password') setPasswordError(false);
        if (name === 'rollNumber') setRollNumberError(false);
        if (name === 'studentName') setStudentNameError(false);
    };

    const guestModeHandler = () => {
        const password = "zxc"

        if (role === "Admin") {
            const email = "yogendra@12"
            const fields = { email, password }
            setGuestLoader(true)
            dispatch(loginUser(fields, role))
        }
        else if (role === "Student") {
            const rollNum = "1"
            const studentName = "Dipesh Awasthi"
            const fields = { rollNum, studentName, password }
            setGuestLoader(true)
            dispatch(loginUser(fields, role))
        }
        else if (role === "Teacher") {
            const email = "tony@12"
            const fields = { email, password }
            setGuestLoader(true)
            dispatch(loginUser(fields, role))
        }
    }

    useEffect(() => {
        if (status === 'success' || currentUser !== null) {
            if (currentRole === 'Admin') {
                navigate('/Admin/dashboard');
            }
            else if (currentRole === 'Student') {
                navigate('/Student/dashboard');
            } else if (currentRole === 'Teacher') {
                const returnPath = location.state?.from;
                navigate(returnPath && returnPath.startsWith('/Teacher/') ? returnPath : '/Teacher/dashboard', { replace: true });
            }
        }
        else if (status === 'failed') {
            setMessage(response)
            setShowPopup(true)
            setLoader(false)
        }
        else if (status === 'error') {
            setMessage("网络连接失败，请检查网络后重试。")
            setShowPopup(true)
            setLoader(false)
            setGuestLoader(false)
        }
    }, [status, currentRole, navigate, error, response, currentUser, location.state]);

    if (role === "Teacher") {
        return (
            <Box sx={{ minHeight: '100dvh', bgcolor: teacherMobileTokens.colors.canvas, display: 'flex', alignItems: 'center', justifyContent: 'center', px: { xs: 1.5, sm: 3 }, py: 3 }}>
                <CssBaseline />
                <Paper elevation={0} sx={{ width: '100%', maxWidth: 430, p: { xs: 2.5, sm: 4 }, borderRadius: `${teacherMobileTokens.radius.card}px`, bgcolor: teacherMobileTokens.colors.surface, border: `1px solid ${teacherMobileTokens.colors.line}`, boxShadow: teacherMobileTokens.shadow }}>
                    <Box component="span" sx={teacherMobileContextCapsuleSx}>老师端登录</Box>
                    <Typography variant="h4" sx={{ mt: 1.5, fontWeight: 900, color: teacherMobileTokens.colors.ink }}>欢迎回来</Typography>
                    <Typography variant="body2" sx={{ mt: 0.75, color: teacherMobileTokens.colors.muted, lineHeight: 1.7 }}>登录后查看课表、班级和学生课后反馈。</Typography>
                    {sessionExpired ? <TeacherStateNotice severity="warning" title="登录状态已失效">请重新登录后继续。</TeacherStateNotice> : null}
                    {showPopup ? <TeacherStateNotice severity="warning" title="登录未完成">{message || "请检查账号和密码后重试。"}</TeacherStateNotice> : null}
                    <Box component="form" noValidate onSubmit={handleSubmit} sx={{ mt: 2 }}>
                        <Stack spacing={1.5}>
                            <TextField required fullWidth id="email" label="账号 / 邮箱" name="email" autoComplete="username" autoFocus error={emailError} helperText={emailError ? '请输入账号或邮箱' : ''} onChange={handleInputChange} sx={{ '& .MuiOutlinedInput-root': { minHeight: 48, borderRadius: `${teacherMobileTokens.radius.control}px` } }} />
                            <TextField required fullWidth name="password" label="密码" type={toggle ? 'text' : 'password'} id="password" autoComplete="current-password" error={passwordError} helperText={passwordError ? '请输入密码' : ''} onChange={handleInputChange} sx={{ '& .MuiOutlinedInput-root': { minHeight: 48, borderRadius: `${teacherMobileTokens.radius.control}px` } }} InputProps={{ endAdornment: <InputAdornment position="end"><IconButton aria-label={toggle ? '隐藏密码' : '显示密码'} onClick={() => setToggle(!toggle)}>{toggle ? <Visibility /> : <VisibilityOff />}</IconButton></InputAdornment> }} />
                            <Button type="submit" fullWidth variant="contained" sx={{ ...teacherMobilePrimaryButtonSx, minHeight: 48, mt: 0.5 }}>{loader ? <CircularProgress size={22} color="inherit" /> : '登录'}</Button>
                            <Button type="button" fullWidth variant="outlined" onClick={() => navigate('/Teacher/complain')} sx={teacherMobileSecondaryButtonSx}>遇到问题？联系管理员</Button>
                        </Stack>
                    </Box>
                </Paper>
            </Box>
        );
    }

    return (
        <ThemeProvider theme={defaultTheme}>
            <Grid container component="main" sx={{ height: '100vh' }}>
                <CssBaseline />
                <Grid item xs={12} sm={8} md={5} component={Paper} elevation={6} square>
                    <Box
                        sx={{
                            my: 8,
                            mx: 4,
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                        }}
                    >
                        <Typography variant="h4" sx={{ mb: 2, color: "#2c2143" }}>
                            {role} Login
                        </Typography>
                        <Typography variant="h7">
                            Welcome back! Please enter your details
                        </Typography>
                        {sessionExpired ? (
                            <Alert severity="warning" sx={{ mt: 2, borderRadius: 3 }}>
                                登录状态已失效，请重新登录。
                            </Alert>
                        ) : null}
                        <Box component="form" noValidate onSubmit={handleSubmit} sx={{ mt: 2 }}>
                            {role === "Student" ? (
                                <>
                                    <TextField
                                        margin="normal"
                                        required
                                        fullWidth
                                        id="rollNumber"
                                        label="Enter your Roll Number"
                                        name="rollNumber"
                                        autoComplete="off"
                                        type="number"
                                        autoFocus
                                        error={rollNumberError}
                                        helperText={rollNumberError && 'Roll Number is required'}
                                        onChange={handleInputChange}
                                    />
                                    <TextField
                                        margin="normal"
                                        required
                                        fullWidth
                                        id="studentName"
                                        label="Enter your name"
                                        name="studentName"
                                        autoComplete="name"
                                        autoFocus
                                        error={studentNameError}
                                        helperText={studentNameError && 'Name is required'}
                                        onChange={handleInputChange}
                                    />
                                </>
                            ) : (
                                <TextField
                                    margin="normal"
                                    required
                                    fullWidth
                                    id="email"
                                    label="Enter your email"
                                    name="email"
                                    autoComplete="email"
                                    autoFocus
                                    error={emailError}
                                    helperText={emailError && 'Email is required'}
                                    onChange={handleInputChange}
                                />
                            )}
                            <TextField
                                margin="normal"
                                required
                                fullWidth
                                name="password"
                                label="Password"
                                type={toggle ? 'text' : 'password'}
                                id="password"
                                autoComplete="current-password"
                                error={passwordError}
                                helperText={passwordError && 'Password is required'}
                                onChange={handleInputChange}
                                InputProps={{
                                    endAdornment: (
                                        <InputAdornment position="end">
                                            <IconButton onClick={() => setToggle(!toggle)}>
                                                {toggle ? (
                                                    <Visibility />
                                                ) : (
                                                    <VisibilityOff />
                                                )}
                                            </IconButton>
                                        </InputAdornment>
                                    ),
                                }}
                            />
                            <Grid container sx={{ display: "flex", justifyContent: "space-between" }}>
                                <FormControlLabel
                                    control={<Checkbox value="remember" color="primary" />}
                                    label="Remember me"
                                />
                                <StyledLink href="#">
                                    Forgot password?
                                </StyledLink>
                            </Grid>
                            <LightPurpleButton
                                type="submit"
                                fullWidth
                                variant="contained"
                                sx={{ mt: 3 }}
                            >
                                {loader ?
                                    <CircularProgress size={24} color="inherit" />
                                    : "Login"}
                            </LightPurpleButton>
                            {!isPublicAuthEntryDisabled && (
                                <Button
                                    fullWidth
                                    onClick={guestModeHandler}
                                    variant="outlined"
                                    sx={{ mt: 2, mb: 3, color: "#7f56da", borderColor: "#7f56da" }}
                                >
                                    Login as Guest
                                </Button>
                            )}
                            {role === "Admin" && !isPublicAuthEntryDisabled &&
                                <Grid container>
                                    <Grid>
                                        Don't have an account?
                                    </Grid>
                                    <Grid item sx={{ ml: 2 }}>
                                        <StyledLink to="/Adminregister">
                                            Sign up
                                        </StyledLink>
                                    </Grid>
                                </Grid>
                            }
                        </Box>
                    </Box>
                </Grid>
                <Grid
                    item
                    xs={false}
                    sm={4}
                    md={7}
                    sx={{
                        backgroundImage: `url(${bgpic})`,
                        backgroundRepeat: 'no-repeat',
                        backgroundColor: (t) =>
                            t.palette.mode === 'light' ? t.palette.grey[50] : t.palette.grey[900],
                        backgroundSize: 'cover',
                        backgroundPosition: 'center',
                    }}
                />
            </Grid>
            <Backdrop
                sx={{ color: '#fff', zIndex: (theme) => theme.zIndex.drawer + 1 }}
                open={guestLoader}
            >
                <CircularProgress color="primary" />
                Please Wait
            </Backdrop>
            <Popup message={message} setShowPopup={setShowPopup} showPopup={showPopup} />
        </ThemeProvider>
    );
}

export default LoginPage

const StyledLink = styled(Link)`
  margin-top: 9px;
  text-decoration: none;
  color: #7f56da;
`;
