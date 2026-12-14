'use client'
import React from 'react';
import { styled } from '@mui/material/styles';
import { Typography } from '@mui/material';

const CustomFormLabel = styled((props: any) => (
  <Typography
    variant="subtitle1"
    fontWeight={500}
    {...props}
    component="label"
    htmlFor={props.htmlFor}
  />
))(() => ({
  fontSize: '0.8125rem',
  marginBottom: '4px',
  marginTop: '16px',
  display: 'block',
}));

export default CustomFormLabel;
