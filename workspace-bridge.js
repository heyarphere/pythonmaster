import {configured} from './supabase-client.js';

// Bookmarked student links reach the active account system. Existing Puter
// learners can always choose the explicit legacy link from the account page.
const parameters = new URLSearchParams(location.search);
if (configured && parameters.get('student') === '1' && parameters.get('legacy') !== '1') {
  location.replace('index.html#account');
}

if (parameters.get('student') === '1' && parameters.get('legacy') === '1') {
  document.querySelector('#planner-storage').textContent = 'Puter study workspace';
}
