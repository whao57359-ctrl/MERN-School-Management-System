import React, { useState } from 'react';
import { Box, Button, Paper, Stack, TextField, Typography } from '@mui/material';
import { ContentCopy } from '@mui/icons-material';
import {
  teacherMobileContextCapsuleSx,
  teacherMobilePrimaryButtonSx,
  teacherMobileTokens,
  TeacherStateNotice,
} from './TeacherMobileShell';

const TeacherComplain = () => {
  const [message, setMessage] = useState('');
  const [notice, setNotice] = useState('');

  const copyFeedback = async () => {
    const text = message.trim();
    if (!text) {
      setNotice('请先写下需要反馈的问题。');
      return;
    }
    try {
      await navigator.clipboard.writeText(text);
      setNotice('反馈内容已复制，可以发送给管理员。');
    } catch (error) {
      setNotice('复制失败，请长按文本手动复制。');
    }
  };

  return (
    <Box sx={styles.page}>
      <Box sx={{ mb: 1.5 }}>
        <Box component="span" sx={teacherMobileContextCapsuleSx}>问题反馈</Box>
        <Typography variant="h5" sx={{ mt: 1.25, fontWeight: 800 }}>告诉我们哪里需要改进</Typography>
        <Typography variant="body2" sx={{ mt: 0.5, color: teacherMobileTokens.colors.muted }}>
          写下遇到的问题，复制后发给管理员，方便快速定位。
        </Typography>
      </Box>
      <Paper sx={styles.card}>
        <Stack spacing={1.5}>
          <TextField
            label="问题描述"
            multiline
            minRows={7}
            fullWidth
            value={message}
            onChange={(event) => { setMessage(event.target.value); setNotice(''); }}
            placeholder="例如：今天进入某个班级时，学生列表没有加载出来。"
          />
          {notice ? <TeacherStateNotice severity={notice.includes('已复制') ? 'success' : 'warning'} title={notice.includes('已复制') ? '反馈已复制' : '需要补充'}>{notice}</TeacherStateNotice> : null}
          <Button type="button" variant="contained" startIcon={<ContentCopy />} onClick={copyFeedback} sx={teacherMobilePrimaryButtonSx}>
            复制反馈内容
          </Button>
        </Stack>
      </Paper>
    </Box>
  );
};

const styles = {
  page: { width: '100%', maxWidth: 720, mx: 'auto', p: { xs: 1.5, sm: 3 }, pb: { xs: 10, sm: 4 } },
  card: { p: { xs: 1.5, sm: 2.5 }, borderRadius: `${teacherMobileTokens.radius.card}px`, bgcolor: teacherMobileTokens.colors.surface, boxShadow: teacherMobileTokens.shadow },
};

export default TeacherComplain;
