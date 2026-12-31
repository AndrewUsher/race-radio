# Synthetic GPX fixture catalog

Use generated or hand-authored GPX only. Never add an activity export, real coordinates, or a fixture copied from a runner. Keep times explicit and include a timezone.

| Case | Fixture shape | Expected behavior |
| --- | --- | --- |
| Basic route | Two or more timed points | Parses and produces positive distance and moving time |
| Segment gap | Two `<trkseg>` blocks | Leaves a visible break and excludes the cross-gap jump |
| Long pause | Same segment with a gap over 30 seconds | Excludes the gap from moving pace |
| Invalid point | Missing time or out-of-range coordinates between valid points | Skips the point and starts a new line |
| Timezone offset | Points with explicit `-05:00` and `-04:00` offsets | Uses absolute instants across the daylight-saving transition |
| Elevation noise | Small alternating changes under the 3 m threshold | Does not add noise to ascent or descent |
| Multi-track | Two track elements with non-overlapping time ranges | Processes segments in timestamp order and keeps a boundary |
| Input limit | 50,001 track points or a file larger than 5 MiB | Rejects before unbounded processing |

The checked-in `fixtures/hill.gpx` has a tiny, fully synthetic climbing route. Parsing unit tests can transform it for timezone and malformed input cases. Generate large-point stress fixtures in memory in test setup rather than checking in multi-megabyte XML.
