import {rememberIntroExposure} from '../../core/demo-exposure.mjs';
// Record only the public example presented by this page. Never read or edit the user's book.
const example=document.body.dataset.demo;
if(example)try{rememberIntroExposure(localStorage,[example]);}catch{}
