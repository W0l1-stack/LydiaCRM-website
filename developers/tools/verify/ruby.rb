require "openssl"

def genuine?(raw_body, timestamp, signature)
  return false unless timestamp.match?(/\A\d+\z/) && (Time.now.to_i - timestamp.to_i).abs <= 300

  digest = OpenSSL::HMAC.hexdigest("SHA256", ENV.fetch("LYDIA_SIGNING_SECRET"), "#{timestamp}.".b + raw_body.b)
  OpenSSL.secure_compare("sha256=#{digest}", signature)
end
