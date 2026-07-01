import { Box, Button, Container, Paper, Stack, Typography } from '@mui/material';
import { useNavigate } from 'react-router-dom';

const ComingSoon = ({ title, description }) => {
    const navigate = useNavigate();

    return (
        <Container maxWidth="md" sx={{ mt: 4, mb: 4 }}>
            <Paper sx={{ p: 3 }}>
                <Stack spacing={2}>
                    <Box>
                        <Typography variant="h4">{title}</Typography>
                        <Typography variant="h6" color="text.secondary">
                            待开发
                        </Typography>
                    </Box>
                    <Typography color="text.secondary">
                        {description}
                    </Typography>
                    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
                        <Button variant="contained" onClick={() => navigate('/Admin/dashboard')}>
                            返回 Admin 首页
                        </Button>
                        <Button variant="outlined" onClick={() => navigate('/Admin/campuses')}>
                            校区管理
                        </Button>
                        <Button variant="outlined" onClick={() => navigate('/Admin/danceclasses')}>
                            班级管理
                        </Button>
                    </Stack>
                </Stack>
            </Paper>
        </Container>
    );
};

export default ComingSoon;
