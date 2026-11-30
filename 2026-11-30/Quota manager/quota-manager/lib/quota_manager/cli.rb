# frozen_string_literal: true

require "dry/cli"
require "etc"
require "fileutils"
require "json"
require "time"

require_relative "version"
require_relative "reader"
require_relative "subjects"

module QuotaManager
  module CLI
    # Commands callable in the executable — dry-cli style, sacct-gem conventions.
    module Commands
      extend Dry::CLI::Registry

      DEFAULT_MOUNT = "/mnt/lustre"
      DEFAULT_SUBJECT = "almalinux"
      SAMPLE_PATH = File.expand_path("../../lab/samples/samples.jsonl", __dir__)

      # Shared plumbing for all commands.
      module Helpers
        def reader(opts)
          forced = if opts[:onbox] then :onbox
                   elsif opts[:twohop] then :twohop
                   elsif opts[:proxyjump] then :proxyjump
                   end
          opts.delete(:onbox); opts.delete(:twohop); opts.delete(:proxyjump)
          QuotaReader.new(mode: forced)
        end

        def current_user_name
          Etc.getlogin || ENV["USER"] || ENV["LOGNAME"] || Etc.getpwuid(Process.uid)&.name
        rescue StandardError
          ENV["USER"]
        end

        def resolve_subject(opts, r)
          kind = opts[:group] ? :group : :user
          name = opts[:group] ||
                 opts[:user] ||
                 default_subject(r)
          [kind, name]
        end

        # On-box: the invoking account. Remote (local tool driving the lab):
        # the lab user — the local user rarely exists on the VM.
        def default_subject(r)
          r.mode == :onbox ? current_user_name : DEFAULT_SUBJECT
        end

        def render_quota(q)
          puts "Quota for #{q.kind || 'user'} #{q.subject} (#{q.id}) on #{q.mount}"
          puts format("  blocks: used %-12d soft %-12s hard %-12s %s",
                      q.used_kb, fmt_limit(q.soft_kb), fmt_limit(q.hard_kb), fmt_grace(q.block_grace))
          puts format("  files : used %-12d soft %-12s hard %-12s %s",
                      q.used_files, fmt_limit(q.soft_files), fmt_limit(q.hard_files), fmt_grace(q.file_grace))
          if q.targets && !q.targets.empty?
            puts "  targets:"
            q.targets.each do |t|
              puts format("    %-28s blocks used %-8s soft %-8s hard %-8s %s",
                          t[:target], t[:used_kb], fmt_limit(t[:soft_kb]), fmt_limit(t[:hard_kb]), fmt_grace(t[:block_grace]))
            end
          else
            puts "  targets: (none visible — quotas disabled, or enablement pending)"
          end
        end

        def fmt_limit(v) = v.to_i.positive? ? v.to_i.to_s : "none"
        def fmt_grace(g) = g.to_s.start_with?("[") ? g : "-"
      end

      # Show one subject's quota (blocks + files + per-target rows).
      class Show < Dry::CLI::Command
        include Helpers

        desc "Show quota usage for a user or group"

        option :user,    aliases: ["-u"], type: :string,  desc: "User name (default: current user)"
        option :group,   aliases: ["-g"], type: :string,  desc: "Group name"
        option :mount,   aliases: ["-m"], type: :string,  desc: "Mount path", default: DEFAULT_MOUNT
        option :json,    aliases: ["-j"], type: :boolean, desc: "Emit JSON"
        option :onbox,   type: :boolean, desc: "Run lfs locally (the deployed mode)"
        option :twohop,  type: :boolean, desc: "Run via rnd@ravage hop"
        option :proxyjump, type: :boolean, desc: "Run via ProxyJump"

        def call(**opts)
          r = reader(opts)
          kind, name = resolve_subject(opts, r)
          q = r.quota(kind, name, opts[:mount] || DEFAULT_MOUNT)
          opts[:json] ? puts(JSON.pretty_generate(q.to_h)) : render_quota(q)
        end
      end

      # List accounts available as quota subjects.
      class List < Dry::CLI::Command
        include Helpers

        desc "List lab accounts (candidate quota subjects)"

        option :group,  aliases: ["-g"], type: :boolean, desc: "List groups instead of users"
        option :limit,  aliases: ["-n"], type: :integer, desc: "Max rows", default: 25
        option :json,   aliases: ["-j"], type: :boolean, desc: "Emit JSON"
        option :onbox,  type: :boolean, desc: "Run getent locally"
        option :twohop, type: :boolean, desc: "Run via rnd@ravage hop"

        def call(**opts)
          kind = opts[:group] ? :group : :user
          subs = QuotaManager::Subjects.new(reader(opts)).list(kind, limit: opts[:limit])
          opts[:json] ? puts(JSON.pretty_generate(subs)) : (puts format("%-16s %s", "NAME", "ID"); subs.each { |s| puts format("%-16s %s", s[:name], s[:id]) })
        end
      end

      # Append a timestamped usage snapshot to the sampler JSONL.
      class Sample < Dry::CLI::Command
        include Helpers

        desc "Append current usage snapshot(s) to lab/samples/samples.jsonl"

        option :user,   aliases: ["-u"], type: :string, desc: "Sample one user (default: current user)"
        option :all,    aliases: ["-A"], type: :boolean, desc: "Sample every listed account"
        option :limit,  aliases: ["-n"], type: :integer, desc: "Max accounts with --all", default: 10
        option :out,    aliases: ["-o"], type: :string, desc: "Alternative JSONL output file"
        option :onbox,  type: :boolean, desc: "Run locally"
        option :twohop, type: :boolean, desc: "Run via rnd@ravage hop"

        def call(**opts)
          r = reader(opts)
          subjects = if opts[:all]
                       QuotaManager::Subjects.new(r).users(limit: opts[:limit]).map { |s| s[:name] }
                     else
                       [opts[:user] || default_subject(r)]
                     end
          out = opts[:out] || SAMPLE_PATH
          FileUtils.mkdir_p(File.dirname(out))
          ts = Time.now.utc.iso8601
          File.open(out, "a") do |f|
            subjects.each do |name|
              q = r.quota(:user, name)
              f.puts({ ts: ts, subject: name, id: q.id, used_kb: q.used_kb,
                       soft_kb: q.soft_kb, hard_kb: q.hard_kb,
                       used_files: q.used_files, block_grace: q.block_grace }.to_json)
            end
          end
          puts "sampled #{subjects.size} subject(s) -> #{out}"
        end
      end

      # Version, sacct-style.
      class Version < Dry::CLI::Command
        desc "Print the version"

        def call(*)
          puts "QuotaManager version #{QuotaManager::VERSION}"
        end
      end

      register "show", Show
      register "list", List
      register "sample", Sample
      register "version", Version, aliases: ["-v", "--version"]
    end
  end
end
