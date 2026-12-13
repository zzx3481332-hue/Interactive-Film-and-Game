import unittest
import hashlib
from opening import checked, shot, check_output


class OpeningTests(unittest.TestCase):
    def test_source_not_silently_replaced(self):
        sample = b'temple'
        expected = hashlib.sha256(sample).hexdigest()
        self.assertEqual(checked(sample, expected), sample)
        with self.assertRaises(ValueError):
            checked(b'black', expected)

    def test_one_clock_for_all_channels(self):
        self.assertEqual(shot(0), ('theft', 0))
        self.assertEqual(shot(83), ('theft', 83))
        self.assertEqual(shot(84), ('chase', 0))
        self.assertEqual(shot(131), ('chase', 47))
        self.assertEqual(shot(132), ('pause', 0))
        self.assertEqual(shot(191), ('pause', 59))
        for f in (-1,192):
            with self.assertRaises(ValueError):
                shot(f)

    def test_delivery_needs_audio_and_exact_picture(self):
        video = dict(codec_type='video', codec_name='h264', nb_read_frames='192',
                     width=1920, height=1080, avg_frame_rate='24/1', pix_fmt='yuv420p')
        sound = dict(codec_type='audio', codec_name='aac', channels=2, duration='8.000')
        check_output([video, sound])
        for streams in ([video], [video, dict(sound, duration='1.00')],
                        [dict(video, nb_read_frames='191'),sound],
                        [dict(video, width=1280),sound]):
            with self.assertRaises(ValueError):
                check_output(streams)
