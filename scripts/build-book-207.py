"""Build the author-approved 2.0.7 manuscript and online chapters."""
from argparse import ArgumentParser
from book207.build import export_bestiary_only, main

if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('--bestiary-only', action='store_true',
                        help='Export the compiled Bestiary as chapter 21.')
    if parser.parse_args().bestiary_only:
        export_bestiary_only()
    else:
        main()
